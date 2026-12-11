// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest'
import { apiOrigin } from './api'
import { searchUsersFromApi } from './users'

afterEach(() => vi.unstubAllGlobals())

test('encodes the user query, forwards cancellation and reads the Laravel page', async () => {
  const fetchApi = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () =>
    Response.json({
      data: [
        { id: '19', name: 'Camille & Co', avatarUrl: '/api/users/19/avatar?v=1' },
        { id: '20', name: 'Camille & Co', avatarUrl: null },
      ],
      meta: { current_page: 2, last_page: 2, per_page: 20, total: 22 },
    }),
  )
  vi.stubGlobal('fetch', fetchApi)
  const { signal } = new AbortController()

  await expect(searchUsersFromApi('Camille & Co', 2, signal)).resolves.toEqual({
    users: [
      { id: '19', name: 'Camille & Co', avatarUrl: `${apiOrigin}/api/users/19/avatar?v=1` },
      { id: '20', name: 'Camille & Co', avatarUrl: null },
    ],
    currentPage: 2,
    lastPage: 2,
    perPage: 20,
    total: 22,
  })
  const [input, init] = fetchApi.mock.calls[0]
  const url = new URL(input)
  expect(url.pathname).toBe('/api/users/search')
  expect(url.searchParams.get('q')).toBe('Camille & Co')
  expect(url.searchParams.get('page')).toBe('2')
  expect(init?.signal).toBe(signal)
})
