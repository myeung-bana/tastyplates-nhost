/**
 * Hasura schema/SQL API URL (`/v2/query`, used for `run_sql`) — pure, no env access.
 *
 * Nhost cloud injects `NHOST_GRAPHQL_URL` as `https://<sub>.graphql.<region>.nhost.run/v1` (no
 * `/graphql` suffix), and `NHOST_HASURA_URL` as `https://<sub>.hasura.<region>.nhost.run`.
 * Rewriting only a trailing `/v1/graphql` left the cloud URL unchanged, so `run_sql` bodies were
 * POSTed to the GraphQL endpoint and rejected ("key \"query\" not found").
 */
export function resolveHasuraQueryUrl(input: { graphqlUrl: string; hasuraUrl?: string | null }): string {
  const hasuraUrl = input.hasuraUrl?.trim()
  if (hasuraUrl) return `${hasuraUrl.replace(/\/+$/, '').replace(/\/v[12](\/.*)?$/, '')}/v2/query`

  const graphqlUrl = input.graphqlUrl.trim().replace(/\/+$/, '')
  // Self-hosted / local: http://host:8080/v1/graphql
  if (/\/v1\/graphql$/.test(graphqlUrl)) return graphqlUrl.replace(/\/v1\/graphql$/, '/v2/query')

  try {
    const url = new URL(graphqlUrl)
    // Nhost cloud: <sub>.graphql.<region>.nhost.run → <sub>.hasura.<region>.nhost.run
    const host = url.host.replace(/^([^.]+)\.graphql\./, '$1.hasura.')
    return `${url.protocol}//${host}/v2/query`
  } catch {
    return `${graphqlUrl.replace(/\/v1$/, '')}/v2/query`
  }
}
