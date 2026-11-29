/**
 * OpenRouter chat completions (OpenAI-compatible). Used only to write reading text.
 *
 * Set as Nhost Secrets (Dashboard → Settings → Secrets; `.secrets` locally) — `nhost/nhost.toml` maps them into the functions:
 *   OPENROUTER_API_KEY   required — https://openrouter.ai/keys
 *   OPENROUTER_MODEL     required — one OpenRouter model id, or a comma-separated fallback list in
 *                        priority order, e.g. "google/gemini-3.1-flash-lite,anthropic/claude-haiku-5.5,openai/gpt-4.1-mini".
 *                        OpenRouter tries the next model when one is down, rate-limited or refuses the request.
 *   OPENROUTER_BASE_URL  optional — defaults to https://openrouter.ai/api/v1
 */

const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1'
const REQUEST_TIMEOUT_MS = 45_000
/** OpenRouter accepts at most this many models in one fallback list. */
export const MAX_FALLBACK_MODELS = 3

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

export class OpenRouterConfigError extends Error {}

/** Parse OPENROUTER_MODEL: comma/whitespace separated ids, de-duplicated, priority order kept. */
export function parseModelList(value: string | undefined | null): string[] {
  const seen = new Set<string>()
  for (const part of (value ?? '').split(/[,\s]+/)) {
    const id = part.trim()
    if (id) seen.add(id)
  }
  return [...seen]
}

export function openRouterConfig(): { apiKey: string; models: string[]; baseUrl: string } {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim() ?? ''
  const models = parseModelList(process.env.OPENROUTER_MODEL)
  if (!apiKey) throw new OpenRouterConfigError('OPENROUTER_API_KEY is not configured')
  if (models.length === 0) throw new OpenRouterConfigError('OPENROUTER_MODEL is not configured')
  if (models.length > MAX_FALLBACK_MODELS) {
    console.warn(`[openrouter] OPENROUTER_MODEL lists ${models.length} models; using the first ${MAX_FALLBACK_MODELS}`)
  }
  const baseUrl = (process.env.OPENROUTER_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/$/, '')
  return { apiKey, models: models.slice(0, MAX_FALLBACK_MODELS), baseUrl }
}

/** Request body: one model, or `models` for OpenRouter's native fallback routing. */
export function buildChatBody(
  models: string[],
  messages: ChatMessage[],
  options?: { temperature?: number; maxTokens?: number },
): Record<string, unknown> {
  return {
    ...(models.length > 1 ? { models } : { model: models[0] }),
    messages,
    temperature: options?.temperature ?? 0.4,
    max_tokens: options?.maxTokens ?? 1200,
    response_format: { type: 'json_object' },
  }
}

/** One completion; returns the assistant text and the model that actually answered (after any fallback). */
export async function openRouterChat(
  messages: ChatMessage[],
  options?: { temperature?: number; maxTokens?: number },
): Promise<{ text: string; model: string }> {
  const { apiKey, models, baseUrl } = openRouterConfig()

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://tastyplates.co',
        'X-Title': 'TastyPlates',
      },
      body: JSON.stringify(buildChatBody(models, messages, options)),
    })

    const json = (await res.json().catch(() => null)) as
      | { choices?: Array<{ message?: { content?: string } }>; model?: string; error?: { message?: string } }
      | null

    if (!res.ok) {
      throw new Error(`OpenRouter ${res.status}: ${json?.error?.message ?? res.statusText}`)
    }
    const text = json?.choices?.[0]?.message?.content ?? ''
    if (!text.trim()) throw new Error('OpenRouter returned an empty reply')
    return { text, model: json?.model ?? models[0] }
  } finally {
    clearTimeout(timer)
  }
}
