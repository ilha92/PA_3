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
  const fetchApi = vi.fn(async (input: string) => respond(new URL(input).pathname))
  vi.stubGlobal('fetch', fetchApi)
  dispose = render(() => <App />, document.body)
  return fetchApi
}

const profile = {
  id: '42',
  name: 'Camille',
  bio: 'Je joue aux RPG.',
  avatarUrl: '/api/users/42/avatar?v=1',
  bannerUrl: '/api/users/42/banner?v=1',
}

test('opens a public profile by ID as a guest and shows no editing controls', async () => {
  const fetchApi = mount('/users/42', (path) =>
    path === '/api/users/42'
      ? Response.json({ data: profile })
      : new Response(null, { status: 401 }),
  )

  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe('Camille'))
  expect(document.querySelector('main')?.textContent).toContain(profile.bio)
  expect(
    Array.from(document.querySelectorAll<HTMLImageElement>('main header img'), (img) => img.src),
  ).toEqual([`${apiOrigin}${profile.bannerUrl}`, `${apiOrigin}${profile.avatarUrl}`])
  expect(document.querySelector('main header button, main header input, main header dl')).toBeNull()
  expect(fetchApi.mock.calls.map(([url]) => new URL(url).pathname)).not.toContain('/api/profile')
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
      return Response.json({
        ...profile,
        name: 'Alex',
        memberSince: '2026-01-01',
        stats: { games: 0, finished: 0, ratings: 0, reviews: 0 },
        favorites: [],
        activity: [],
      })
    }
    return new Response(null, { status: 404 })
  })

  await vi.waitFor(() => expect(document.querySelector('main h1')?.textContent).toBe('Alex'))
  expect(document.querySelector('main header')?.textContent).toContain(fr.profile.edit)
  expect(document.querySelectorAll('main header input[type="file"]')).toHaveLength(2)
  expect(document.querySelector('main header dl')).not.toBeNull()
  expect(fetchApi.mock.calls.map(([url]) => new URL(url).pathname)).not.toContain('/api/users/42')
})
