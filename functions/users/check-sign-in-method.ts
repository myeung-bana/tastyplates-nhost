import type { Request, Response } from 'express'
import { z } from 'zod'
import { hasuraAdmin } from '../_lib/hasura'
import { ok, fail } from '../_lib/respond'

const BodySchema = z.object({ email: z.string().trim().toLowerCase().email() })

// Nhost tracks `auth.users` as `users`; `passwordHash` and `userProviders` are admin-only.
const GET_USER_METHOD = `
  query SignInMethod($email: citext!) {
    users(where: { email: { _eq: $email } }, limit: 1) {
      passwordHash
      userProviders { providerId }
    }
  }
`

/**
 * POST { email } → { method: 'google' | 'other' } — called by the app only after an email sign-in
 * fails, to say "This email uses Google sign-in" instead of the generic error.
 *
 * Only a Google-only account (no password, Google provider) is reported; everything else —
 * wrong password, unknown email — comes back as 'other', so the generic "Email or password is
 * incorrect" never reveals which one was wrong.
 */
export default async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = BodySchema.safeParse(req.body)
    if (!parsed.success) return fail(res, 'Invalid body: email is required', 400)

    const data = await hasuraAdmin<{
      users: Array<{ passwordHash: string | null; userProviders: Array<{ providerId: string }> }>
    }>(GET_USER_METHOD, { email: parsed.data.email })

    const user = data.users?.[0]
    const googleOnly =
      Boolean(user) && !user!.passwordHash && user!.userProviders.some((p) => p.providerId === 'google')

    ok(res, { method: googleOnly ? 'google' : 'other' })
  } catch (error) {
    console.error('[users/check-sign-in-method]', error)
    // Fail closed to the generic message.
    ok(res, { method: 'other' })
  }
}
