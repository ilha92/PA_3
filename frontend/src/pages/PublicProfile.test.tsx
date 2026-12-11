// @vitest-environment jsdom
import { render } from 'solid-js/web'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../App'
import en from '../i18n/locales/en.json'
import fr from '../i18n/locales/fr.json'
import { apiOrigin } from '../services/api'

let dispose: (() => void) | undefined

afterEach(() => {
  dispose?.()
  vi.unstubAllGlobals()
  localStorage.clear()
})

function mount(path: string, respond: (path: string) => Response | Promise<Response>) {
  history.replaceState(null, '', path)
  const fetchApi = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>(async (input) =>
    respond(new URL(input).pathname),
  )
  vi.stubGlobal('fetch', fetchApi)
  dispose = render(() => <App />, document.body)
  return fetchApi
}

const celeste = {
  id: '7',
  slug: 'celeste',
  title: 'Celeste',
  releaseYear: 2018,
  developer: 'Maddy Makes Games',
  genres: [],
  coverUrl: '/covers/celeste.jpg',
}

const profile = {
  id: '42',
  name: 'Camille',
  bio: 'Je joue aux RPG.',
  avatarUrl: '/api/users/42/avatar?v=1',
  bannerUrl: '/api/users/42/banner?v=1',
  memberSince: '2026-01-01',
  stats: { games: 1, finished: 1, ratings: 1, reviews: 1, followers: 0, following: 0 },
  isFollowing: false,
  favorites: [celeste],
  activity: [
    { game: celeste, score: 5, status: 'termine', review: 'Superbe.', date: '2026-12-01' },
  ],
}

function respondAsGuest(path: string) {
  if (path === '/api/users/42') return Response.json({ data: profile })
  if (path === '/api/users/42/library') {
    return Response.json({ data: [{ status: 'termine', review: null, game: celeste }] })
  }
  return new Response(null, { status: 401 })
}

test('opens a public profile by ID as a guest with favorites, activity and games', async () => {
  const fetchApi = mount('/users/42', respondAsGuest)

  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe('Camille'))
  expect(document.querySelector('main')?.textContent).toContain(profile.bio)
  expect(
    Array.from(document.querySelectorAll<HTMLImageElement>('main header img'), (img) => img.src),
  ).toEqual([`${apiOrigin}${profile.bannerUrl}`, `${apiOrigin}${profile.avatarUrl}`])
  expect(document.querySelector('main header input')).toBeNull()
  expect(
    Array.from(document.querySelectorAll('main header button'), (button) => button.textContent),
  ).toEqual([fr.profile.follow])
  expect(document.querySelectorAll('#profile-favorites-title + ol li')).toHaveLength(1)
  expect(document.querySelector('main')?.textContent).toContain('Superbe.')
  expect(document.querySelector('main')?.textContent).not.toContain(fr.profile.addFavorite)
  await vi.waitFor(() =>
    expect(
      document.querySelector('#profile-games-title ~ ul a[href="/games/celeste"]'),
    ).not.toBeNull(),
  )
  expect(fetchApi.mock.calls.map(([url]) => new URL(url).pathname)).not.toContain('/api/profile')
})

test('lets a signed-in user follow and unfollow a profile', async () => {
  const fetchApi = mount('/users/42', (path) => {
    if (path === '/api/user') return Response.json({ id: 8, name: 'Alex' })
    if (path === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
    if (path === '/api/users/42/follow') {
      const following = fetchApi.mock.calls.at(-1)?.[1]?.method === 'POST'
      return Response.json({
        data: {
          ...profile,
          isFollowing: following,
          stats: { ...profile.stats, followers: Number(following) },
        },
      })
    }
    return respondAsGuest(path)
  })
  const followButton = () => document.querySelector<HTMLButtonElement>('main header button')

  await vi.waitFor(() => expect(followButton()?.textContent).toBe(fr.profile.follow))
  followButton()?.click()
  await vi.waitFor(() => expect(followButton()?.textContent).toBe(fr.profile.following))
  expect(followButton()?.getAttribute('aria-pressed')).toBe('true')
  expect(document.querySelector('main header dl')?.textContent).toContain(
    `1${fr.profile.stats.followers}`,
  )

  followButton()?.click()
  await vi.waitFor(() => expect(followButton()?.textContent).toBe(fr.profile.follow))
  expect(
    fetchApi.mock.calls
      .filter(([url]) => new URL(url).pathname === '/api/users/42/follow')
      .map(([, init]) => init?.method),
  ).toEqual(['POST', 'DELETE'])
})

test('sends guests to the login page when they try to follow', async () => {
  mount('/users/42', respondAsGuest)

  await vi.waitFor(() => expect(document.querySelector('main header button')).not.toBeNull())
  document.querySelector<HTMLButtonElement>('main header button')?.click()
  await vi.waitFor(() => expect(location.pathname).toBe('/login'))
})

test('redirects to the personal profile when the signed-in user opens their own page', async () => {
  mount('/users/42', (path) => {
    if (path === '/api/user') return Response.json({ id: 42, name: 'Camille' })
    return respondAsGuest(path)
  })

  await vi.waitFor(() => expect(location.pathname).toBe('/profile'))
})

test('announces loading and retries after a server error', async () => {
  let resolve!: (response: Response) => void
  const pending = new Promise<Response>((done) => {
    resolve = done
  })
  const respond = vi
    .fn((): Response | Promise<Response> => Response.json({ data: profile }))
    .mockReturnValueOnce(pending)
  mount('/users/42', (path) =>
    path === '/api/users/42' ? respond() : new Response(null, { status: 401 }),
  )

  expect(document.querySelector('main [role="status"]')?.textContent).toContain(
    fr.publicProfile.loading,
  )
  resolve(new Response(null, { status: 503 }))
  await vi.waitFor(() =>
    expect(document.querySelector('main [role="alert"]')?.textContent).toContain(
      fr.publicProfile.error,
    ),
  )
  document.querySelector<HTMLButtonElement>('main button')?.click()
  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe('Camille'))
  expect(respond).toHaveBeenCalledTimes(2)
})

test('shows a translated not-found state for a 404', async () => {
  localStorage.setItem('replay.locale', 'en')
  mount('/users/404', () => new Response(null, { status: 404 }))

  await vi.waitFor(() =>
    expect(document.querySelector('main [role="status"]')?.textContent).toContain(
      en.publicProfile.notFound,
    ),
  )
  expect(document.querySelector('main [role="alert"]')).toBeNull()
})

test('keeps the personal profile behind sign-in for guests', async () => {
  const fetchApi = mount('/profile', () => new Response(null, { status: 401 }))

  await vi.waitFor(() => expect(document.querySelector('main a[href="/login"]')).not.toBeNull())
  expect(fetchApi.mock.calls.map(([url]) => new URL(url).pathname)).not.toContain('/api/profile')
})

test('preserves editing controls on the signed-in personal profile', async ({ onTestFinished }) => {
  if (!HTMLDialogElement.prototype.close) {
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: vi.fn(),
    })
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
    })
  }

  const fetchApi = mount('/profile', (path) => {
    if (path === '/api/user') return Response.json({ id: 8, name: 'Alex' })
    if (path === '/api/profile') {
      return Response.json({ ...profile, id: '8', name: 'Alex', favorites: [], activity: [] })
    }
    return new Response(null, { status: 404 })
  })

  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe('Alex'))
  expect(document.querySelector('main header')?.textContent).toContain(fr.profile.edit)
  expect(document.querySelectorAll('main header input[type="file"]')).toHaveLength(2)
  expect(document.querySelector('main header dl')).not.toBeNull()
  expect(fetchApi.mock.calls.map(([url]) => new URL(url).pathname)).not.toContain('/api/users/42')
})
