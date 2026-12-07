import { vi } from 'vitest'

export interface MockResponse {
  status?: number
  body?: unknown
}

/**
 * Replace global.fetch with a queue of canned JSON responses and return the
 * mock so tests can inspect URLs, methods and bodies.
 */
export function mockFetch(...responses: MockResponse[]) {
  const queue = [...responses]

  const mock = vi.fn(
    async (_input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
      const next = queue.shift()
      if (!next) throw new Error('mockFetch: unexpected request — queue is empty')

      return new Response(next.body === undefined ? null : JSON.stringify(next.body), {
        status: next.status ?? 200,
        headers: { 'Content-Type': 'application/json' },
      })
    },
  )

  vi.stubGlobal('fetch', mock)
  return mock
}
