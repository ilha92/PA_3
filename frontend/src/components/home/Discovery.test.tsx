// @vitest-environment jsdom
import { MemoryRouter, Route } from '@solidjs/router'
import { render } from 'solid-js/web'
import { afterEach, expect, test, vi } from 'vitest'
import { I18nProvider } from '../../i18n'
import fr from '../../i18n/locales/fr.json'
import type { Game } from '../../types/game'
import { FavoritePicker } from '../profile/FavoritePicker'
import { Discovery } from './Discovery'

let dispose: (() => void) | undefined

afterEach(() => {
  dispose?.()
  vi.unstubAllGlobals()
  localStorage.clear()
})

function search(value: string) {
  const field = document.querySelector<HTMLInputElement>('input[type="search"]')!
  field.value = value
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

function game(title: string, id = '1'): Game {
  return {
    id,
    slug: title.toLowerCase(),
    title,
    releaseYear: 2020,
    developer: 'Replay',
    genres: [],
    coverUrl: '/covers/placeholder.svg',
    backgroundUrl: null,
    rating: null,
    communityRating: null,
    communityRatingCount: 0,
    summary: null,
  }
}

function page<T>(data: T[], total = data.length, currentPage = 1, lastPage = 1) {
  return Response.json({
    data,
    meta: { total, current_page: currentPage, last_page: lastPage, per_page: 20 },
  })
}

test('one query searches both APIs and a late response cannot replace newer results', async () => {
  const pending: Array<{ finish: (value: Response) => void; signal?: AbortSignal | null }> = []
  const fetchApi = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input)
    if (url.pathname === '/api/genres') return Response.json({ data: ['RPG'] })
    if (url.searchParams.get('q') === 'old') {
      return new Promise<Response>((finish) => pending.push({ finish, signal: init?.signal }))
    }
    return url.pathname === '/api/users/search'
      ? page([{ id: '7', name: 'New', avatarUrl: null }], 3)
      : url.searchParams.get('page') === '2'
        ? page([game('Another', '2')], 2, 2, 2)
        : page([game('Recent')], 2, 1, 2)
  })
  vi.stubGlobal('fetch', fetchApi)
  dispose = render(
    () => (
      <I18nProvider>
        <MemoryRouter>
          <Route path="/" component={() => <Discovery games={[]} />} />
        </MemoryRouter>
      </I18nProvider>
    ),
    document.body,
  )

  search('   ')
  expect(fetchApi.mock.calls.map(([url]) => new URL(url).pathname)).toEqual(['/api/genres'])
  search('old')
  expect(pending).toHaveLength(2)
  search(' new ')
  await vi.waitFor(() => expect(document.body.textContent).toContain('Utilisateurs trouvés : 3'))
  expect(document.querySelector('a[href="/games/recent"]')).not.toBeNull()
  expect(pending.every(({ signal }) => signal?.aborted)).toBe(true)
  pending[0].finish(page([game('Stale')]))
  pending[1].finish(page([], 99))
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(document.body.textContent).not.toContain('Utilisateurs trouvés : 99')
  expect(document.querySelector('a[href="/games/stale"]')).toBeNull()

  const loadMore = Array.from(document.querySelectorAll('button')).find(
    (button) => button.textContent?.trim() === fr.discovery.loadMore,
  )
  expect(loadMore).toBeDefined()
  loadMore!.click()
  await vi.waitFor(() => {
    const links = Array.from(document.querySelectorAll('.shelf a'), (link) =>
      link.getAttribute('href'),
    )
    expect(links).toEqual(['/games/another', '/games/recent'])
  })

  document.querySelector<HTMLButtonElement>('[aria-controls="genre-options"]')!.click()
  const genre = document.querySelector<HTMLInputElement>('#genre-options input[type="checkbox"]')!
  genre.click()
  const requests = fetchApi.mock.calls.map(([url]) => new URL(url))
  expect(requests.filter((url) => url.pathname === '/api/users/search')).toHaveLength(2)
  expect(requests.at(-1)?.searchParams.get('genres[]')).toBe('RPG')
  expect(requests.at(-1)?.searchParams.get('page')).toBe('1')

  search('')
  expect(document.body.textContent).not.toContain('Utilisateurs trouvés')
})

test('the favorite picker searches only games and keeps exclusion and selection', async ({
  onTestFinished,
}) => {
  for (const method of ['showModal', 'close'] as const) {
    if (HTMLDialogElement.prototype[method]) continue
    Object.defineProperty(HTMLDialogElement.prototype, method, {
      configurable: true,
      value: vi.fn(),
    })
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLDialogElement.prototype, method)
    })
  }
  const favorite = game('Included', '2')
  const picked = vi.fn()
  const fetchApi = vi.fn<(input: string) => Promise<Response>>(async () =>
    page([game('Excluded'), favorite]),
  )
  vi.stubGlobal('fetch', fetchApi)
  dispose = render(
    () => (
      <I18nProvider>
        <FavoritePicker open exclude={['1']} onPick={picked} onClose={() => {}} />
      </I18nProvider>
    ),
    document.body,
  )

  expect(document.querySelector('dialog input')?.getAttribute('placeholder')).toBe(
    fr.discovery.searchPlaceholder,
  )
  search(' g ')
  await new Promise((resolve) => setTimeout(resolve, 300))
  expect(fetchApi).not.toHaveBeenCalled()
  search(' game ')
  await vi.waitFor(() =>
    expect(document.querySelector('dialog li button')?.textContent).toContain('Included'),
  )
  expect(document.querySelector('dialog ul')?.textContent).not.toContain('Excluded')
  expect(fetchApi).toHaveBeenCalledTimes(1)
  const url = new URL(fetchApi.mock.calls[0][0])
  expect(url.pathname).toBe('/api/games/search')
  expect(url.searchParams.get('q')).toBe('game')
  document.querySelector<HTMLButtonElement>('dialog li button')!.click()
  expect(picked).toHaveBeenCalledWith(favorite)
})
