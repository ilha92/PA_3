// @vitest-environment jsdom
import { render } from 'solid-js/web'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../App'
import fr from '../i18n/locales/fr.json'

let dispose: (() => void) | undefined

afterEach(() => {
  dispose?.()
  vi.unstubAllGlobals()
  localStorage.clear()
})

function pageResponse(page: number, total = 45) {
  const last = Math.max(1, Math.ceil(total / 20))
  const data =
    total && page <= last
      ? [
          {
            id: String(page),
            slug: `game-${page}`,
            title: `Jeu ${page}`,
            releaseYear: 2020,
            developer: 'Replay',
            genres: [],
            coverUrl: '/covers/placeholder.svg',
            backgroundUrl: null,
            rating: null,
            communityRating: 4.5,
            communityRatingCount: 2,
            summary: null,
          },
        ]
      : []
  return Response.json({ data, meta: { current_page: page, last_page: last, total } })
}

function mount(
  path: string,
  respond: (page: number, signal?: AbortSignal) => Response | Promise<Response> = (page) =>
    pageResponse(page),
) {
  history.replaceState(null, '', path)
  vi.stubGlobal('scrollTo', vi.fn())
  const fetchApi = vi.fn(async (input: string, options?: RequestInit) => {
    const url = new URL(input)
    if (url.pathname === '/api/games') {
      return respond(Number(url.searchParams.get('page')), options?.signal ?? undefined)
    }
    return new Response(null, { status: 401 })
  })
  vi.stubGlobal('fetch', fetchApi)
  dispose = render(() => <App />, document.body)
}

function button(label: string) {
  const control = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).find(
    (element) => element.textContent?.trim() === label,
  )
  if (!control) throw new Error(`Bouton introuvable - ${label}`)
  return control
}

async function expectPage(page: number) {
  await vi.waitFor(() => {
    expect(document.querySelector(`main li a[href="/games/game-${page}"]`)?.textContent).toContain(
      `Jeu ${page}`,
    )
  })
}

test('loads a direct link and supports previous, next, page selection and browser history', async () => {
  mount('/games?page=2')
  await expectPage(2)
  expect(document.querySelector('main nav [role="status"]')?.textContent).toContain('Page 2 sur 3')
  const communityRating = document.querySelector(
    `main a[href="/games/game-2"] [title="${fr.discovery.communityRatingLabel}"]`,
  )
  expect(communityRating?.textContent).toContain('4,5')
  expect(communityRating?.textContent).toContain('(2)')

  button(fr.catalog.previous).click()
  await expectPage(1)
  expect(location.search).toBe('?page=1')
  expect(button(fr.catalog.previous).disabled).toBe(true)
  button(fr.catalog.next).click()
  await expectPage(2)

  const input = document.querySelector<HTMLInputElement>('input[name="page"]')!
  input.value = '3'
  button(fr.catalog.goToPage).click()
  await expectPage(3)
  expect(location.search).toBe('?page=3')
  expect(button(fr.catalog.next).disabled).toBe(true)

  history.back()
  await expectPage(2)
  expect(location.search).toBe('?page=2')
  history.forward()
  await expectPage(3)
})

test.each([
  ['/games?page=oops', 1],
  ['/games?page=0', 1],
  ['/games?page=99', 3],
])('normalizes %s to page %i', async (path, expected) => {
  mount(path)
  await expectPage(expected)
  expect(location.search).toBe(`?page=${expected}`)
})

test('shows an empty catalogue after normalizing a deep link', async () => {
  mount('/games?page=3', (page) => pageResponse(page, 0))
  await vi.waitFor(() =>
    expect(document.querySelector('main')?.textContent).toContain(fr.catalog.empty),
  )
  expect(location.search).toBe('?page=1')
  expect(document.querySelector('main nav')).toBeNull()
})

test('announces loading and retries the same page after an API error', async () => {
  let resolve!: (response: Response) => void
  const response = new Promise<Response>((done) => {
    resolve = done
  })
  const respond = vi
    .fn((): Response | Promise<Response> => pageResponse(2))
    .mockReturnValueOnce(response)
  mount('/games?page=2', respond)
  expect(document.querySelector('main [role="status"]')?.textContent).toContain(fr.catalog.loading)
  resolve(new Response(null, { status: 503 }))
  await vi.waitFor(() =>
    expect(document.querySelector('main [role="alert"]')?.textContent).toContain(
      fr.catalog.requestError,
    ),
  )
  button(fr.catalog.retry).click()
  await expectPage(2)
  expect(respond.mock.calls).toHaveLength(2)
  expect(location.search).toBe('?page=2')
})

test('aborts a superseded request and ignores its late response', async () => {
  let complete!: (response: Response) => void
  let firstSignal: AbortSignal | undefined
  mount('/games?page=1', (page, signal) => {
    if (page !== 1) return pageResponse(page)
    firstSignal = signal
    return new Promise((resolve) => {
      complete = resolve
    })
  })
  history.pushState(null, '', '/games?page=3')
  window.dispatchEvent(new PopStateEvent('popstate'))
  await expectPage(3)
  expect(firstSignal?.aborted).toBe(true)
  complete(pageResponse(1))
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(document.querySelector('main li a[href="/games/game-1"]')).toBeNull()
  await expectPage(3)
})
