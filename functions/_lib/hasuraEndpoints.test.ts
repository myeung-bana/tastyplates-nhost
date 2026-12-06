import { describe, expect, it } from 'vitest'

import { resolveHasuraQueryUrl } from './hasuraEndpoints'

describe('resolveHasuraQueryUrl', () => {
  it('maps the Nhost cloud GraphQL URL (…/v1) to the Hasura host', () => {
    expect(resolveHasuraQueryUrl({ graphqlUrl: 'https://abc.graphql.ap-southeast-1.nhost.run/v1' })).toBe(
      'https://abc.hasura.ap-southeast-1.nhost.run/v2/query',
    )
  })

  it('prefers NHOST_HASURA_URL when set', () => {
    expect(
      resolveHasuraQueryUrl({
        graphqlUrl: 'https://abc.graphql.ap-southeast-1.nhost.run/v1',
        hasuraUrl: 'https://abc.hasura.ap-southeast-1.nhost.run/',
      }),
    ).toBe('https://abc.hasura.ap-southeast-1.nhost.run/v2/query')
  })

  it('keeps self-hosted …/v1/graphql working', () => {
    expect(resolveHasuraQueryUrl({ graphqlUrl: 'http://localhost:8080/v1/graphql' })).toBe('http://localhost:8080/v2/query')
  })

  it('handles the local Nhost CLI URL', () => {
    expect(resolveHasuraQueryUrl({ graphqlUrl: 'https://local.graphql.local.nhost.run/v1' })).toBe(
      'https://local.hasura.local.nhost.run/v2/query',
    )
  })
})
