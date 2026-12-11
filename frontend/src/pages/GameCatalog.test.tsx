// @vitest-environment jsdom
import { render } from 'solid-js/web'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../App'
import fr from '../i18n/locales/fr.json'
import { clearAllGamesCache } from '../services/games'

let dispose: (() => void) | undefined

afterEach(() => {
  dispose?.()
  vi.unstubAllGlobals()
  localStorage.clear()
  clearAllGamesCache()
})

// Le catalogue complet renvoyé par /api/games/all, volontairement dans le désordre.
function catalogueResponse(total = 45) {
  const data = Array.from({ length: total }, (_, index) => {
    const number = String(total - index).padStart(2, '0')
    return {
      id: number,
      slug: `game-${number}`,
      title: `Jeu ${number}`,
      releaseYear: 2000 + ((total - index) % 20),
      developer: 'Replay',
      genres: [
        number === '07' || (+number > 25 && +number <= 30)
          ? 'Puzzle'
          : +number <= 25
            ? 'Adventure'
            : 'Action',
      ],
      coverUrl: '/covers/placeholder.svg',
      rating: null,
      // Seul le jeu 07 a la meilleure note, et un jeu sur cinq n'a pas de note des joueurs.
      communityRating: number === '07' ? 5 : index % 5 === 0 ? null : 3,
      communityRatingCount: 2,
    }
  })
  return Response.json({ data })
}

function mount(
  path: string,
  respond: () => Response | Promise<Response> = catalogueResponse,
  respondGenres = () => Response.json({ data: ['Action', 'Adventure', 'Puzzle'] }),
  desktop = Object.assign(new EventTarget(), { matches: true }),
) {
  history.replaceState(null, '', path)
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query) => {
      expect(query).toBe('(min-width: 64rem)')
      return desktop
    }),
  )
  const fetchApi = vi.fn(async (input: string) => {
    const url = new URL(input)
    if (url.pathname === '/api/games/all') return respond()
    if (url.pathname === '/api/genres') return respondGenres()
    return new Response(null, { status: 401 })
  })
  vi.stubGlobal('fetch', fetchApi)
  dispose = render(() => <App />, document.body)
  return fetchApi
}

function button(label: string) {
  const control = Array.from(document.querySelectorAll<HTMLButtonElement>('main button')).find(
    (element) => element.textContent?.trim() === label,
  )
  if (!control) throw new Error(`Bouton introuvable - ${label}`)
  return control
}

// Les titres des cartes affichées, dans l'ordre.
const shownTitles = () =>
  Array.from(document.querySelectorAll('main li h3')).map((title) => title.textContent)

async function expectFirstGame(title: string) {
  await vi.waitFor(() => expect(shownTitles()[0]).toBe(title))
}

function searchField() {
  const field = document.querySelector<HTMLInputElement>(
    'main input[type="search"]:not(fieldset input)',
  )
  if (!field) throw new Error('Champ de recherche introuvable')
  return field
}

function search(value: string) {
  const field = searchField()
  field.value = value
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

function genreCheckbox(genre: string) {
  return Array.from(
    document.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]'),
  ).find((input) => input.labels?.[0]?.textContent?.trim() === genre)
}

// Choisit une option dans un menu déroulant, repéré par son libellé.
function choose(label: string, value: string) {
  const select = Array.from(document.querySelectorAll('main label'))
    .find((element) => element.textContent?.includes(label))
    ?.querySelector('select')
  if (!select) throw new Error(`Menu introuvable - ${label}`)
  select.value = value
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

test('loads a direct link and supports previous, next, page selection and browser history', async () => {
  const fetchApi = mount('/games?page=2')
  // Tri par titre de A à Z par défaut : la page 2 commence au 21e jeu.
  await expectFirstGame('Jeu 21')
  expect(shownTitles()).toHaveLength(20)
  expect(document.querySelector('main nav [role="status"]')?.textContent).toContain('Page 2 sur 3')
  const communityRating = document.querySelector(
    `main a[href="/games/game-22"] [title="${fr.discovery.communityRatingLabel}"]`,
  )
  expect(communityRating?.textContent).toContain('3,0')
  expect(communityRating?.textContent).toContain('(2)')

  button(fr.catalog.previous).click()
  await expectFirstGame('Jeu 01')
  expect(location.search).toBe('?page=1')
  expect(button(fr.catalog.previous).disabled).toBe(true)
  button(fr.catalog.next).click()
  await expectFirstGame('Jeu 21')

  const input = document.querySelector<HTMLInputElement>('input[name="page"]')!
  input.value = '3'
  button(fr.catalog.goToPage).click()
  await expectFirstGame('Jeu 41')
  expect(shownTitles()).toHaveLength(5)
  expect(location.search).toBe('?page=3')
  expect(button(fr.catalog.next).disabled).toBe(true)

  history.back()
  await expectFirstGame('Jeu 21')
  expect(location.search).toBe('?page=2')
  history.forward()
  await expectFirstGame('Jeu 41')

  // Changer de page ne retélécharge pas le catalogue (on ne compte pas l'appel à /api/user).
  const catalogueCalls = fetchApi.mock.calls.filter(
    ([input]) => new URL(input).pathname === '/api/games/all',
  )
  expect(catalogueCalls).toHaveLength(1)
})

test.each([
  ['/games?page=oops', 1, 'Jeu 01'],
  ['/games?page=0', 1, 'Jeu 01'],
  ['/games?page=99', 3, 'Jeu 41'],
])('normalizes %s to page %i', async (path, expected, firstGame) => {
  mount(path)
  await expectFirstGame(firstGame)
  await vi.waitFor(() => expect(location.search).toBe(`?page=${expected}`))
})

test('shows an empty catalogue after normalizing a deep link', async () => {
  mount('/games?page=3', () => catalogueResponse(0))
  await vi.waitFor(() =>
    expect(document.querySelector('main')?.textContent).toContain(fr.catalog.empty),
  )
  expect(location.search).toBe('?page=1')
  expect(document.querySelector('main nav')).toBeNull()
})

test('announces loading and retries after an API error', async () => {
  let resolve!: (response: Response) => void
  const response = new Promise<Response>((done) => {
    resolve = done
  })
  const respond = vi
    .fn((): Response | Promise<Response> => catalogueResponse())
    .mockReturnValueOnce(response)
  mount('/games?page=2', respond)
  expect(document.querySelector('main [role="status"]:not(fieldset *)')?.textContent).toContain(
    fr.catalog.loading,
  )
  resolve(new Response(null, { status: 503 }))
  await vi.waitFor(() =>
    expect(document.querySelector('main [role="alert"]')?.textContent).toContain(
      fr.catalog.requestError,
    ),
  )
  button(fr.catalog.retry).click()
  await expectFirstGame('Jeu 21')
  expect(respond.mock.calls).toHaveLength(2)
  expect(location.search).toBe('?page=2')
})

test('sorts the whole catalogue by player rating and shows the time and comparisons', async () => {
  mount('/games?page=2')
  await expectFirstGame('Jeu 21')

  choose(fr.catalog.sortBy, 'rating')

  // Meilleure note d'abord (le choix de la note passe en décroissant), retour à la page 1.
  await expectFirstGame('Jeu 07')
  expect(location.search).toBe('?page=1')
  expect(document.querySelector<HTMLSelectElement>('main select')?.value).toBe('rating')
  const stats = document.querySelector('main [aria-live="polite"]')?.textContent ?? ''
  expect(stats).toContain(fr.discovery.mergeSort)
  expect(stats).toContain('45 jeux triés')
  expect(stats).toContain('comparaisons')

  // Les jeux sans note des joueurs sont à la fin : la dernière page n'a que des jeux sans note.
  button(fr.catalog.next).click()
  await vi.waitFor(() => expect(location.search).toBe('?page=2'))
  button(fr.catalog.next).click()
  await vi.waitFor(() => expect(location.search).toBe('?page=3'))
  const lastCards = Array.from(document.querySelectorAll('main li'))
  expect(lastCards.some((card) => card.textContent?.includes(fr.discovery.noRating))).toBe(true)
})

test('sorts by title from Z to A with the chosen algorithm', async () => {
  mount('/games')
  await expectFirstGame('Jeu 01')

  choose(fr.catalog.sortOrder, 'desc')
  await expectFirstGame('Jeu 45')

  choose(fr.discovery.sortAlgorithm, 'insertion')
  await vi.waitFor(() =>
    expect(document.querySelector('main [aria-live="polite"]')?.textContent).toContain(
      fr.discovery.insertionSort,
    ),
  )
  expect(shownTitles()[0]).toBe('Jeu 45')
})

test('filters titles case-insensitively and resets the current page without adding history', async () => {
  const fetchApi = mount('/games?page=2')
  await expectFirstGame('Jeu 21')
  const historyLength = history.length

  search(' jEU 0 ')
  await expectFirstGame('Jeu 01')
  expect(shownTitles()).toHaveLength(9)
  expect(new URLSearchParams(location.search).get('q')).toBe(' jEU 0 ')
  expect(new URLSearchParams(location.search).get('page')).toBe('1')
  expect(history.length).toBe(historyLength)
  expect(document.querySelector('main a[href="/games/game-01"]')).not.toBeNull()

  search('introuvable')
  await vi.waitFor(() =>
    expect(document.querySelector('main [role="status"]:not(fieldset *)')?.textContent).toContain(
      fr.catalog.noMatches,
    ),
  )
  expect(shownTitles()).toHaveLength(0)

  search('')
  await expectFirstGame('Jeu 01')
  expect(shownTitles()).toHaveLength(20)
  expect(new URLSearchParams(location.search).has('q')).toBe(false)
  expect(
    fetchApi.mock.calls.filter(([url]) => new URL(url).pathname.startsWith('/api/games')),
  ).toHaveLength(1)
})

test('restores a search and page from the URL and follows browser history', async () => {
  mount('/games?q=JEU&page=2')
  await expectFirstGame('Jeu 21')
  expect(searchField().value).toBe('JEU')

  button(fr.catalog.next).click()
  await expectFirstGame('Jeu 41')
  expect(location.search).toBe('?q=JEU&page=3')
  expect(button(fr.catalog.next).disabled).toBe(true)

  search('jeu 0')
  await expectFirstGame('Jeu 01')
  history.back()
  await expectFirstGame('Jeu 21')
  expect(searchField().value).toBe('JEU')
  expect(location.search).toBe('?q=JEU&page=2')

  history.forward()
  await expectFirstGame('Jeu 01')
  expect(searchField().value).toBe('jeu 0')
})

test('sorts the filtered results by community rating', async () => {
  mount('/games?q=jeu+0')
  await expectFirstGame('Jeu 01')
  choose(fr.catalog.sortBy, 'rating')
  await expectFirstGame('Jeu 07')
  expect(shownTitles()).toHaveLength(9)
  expect(new URLSearchParams(location.search).get('q')).toBe('jeu 0')
})

test('loads genres and lets users remove selections hidden by the genre search', async () => {
  const fetchApi = mount('/games?q=jeu+0')
  await vi.waitFor(() => expect(genreCheckbox('Adventure')).toBeDefined())
  expect(fetchApi.mock.calls.some(([url]) => new URL(url).pathname === '/api/genres')).toBe(true)
  genreCheckbox('Adventure')!.click()
  await vi.waitFor(() => expect(shownTitles()).toHaveLength(8))
  genreCheckbox('Puzzle')!.click()
  await vi.waitFor(() => expect(shownTitles()).toHaveLength(9))
  expect(new URLSearchParams(location.search).getAll('genre')).toEqual(['Adventure', 'Puzzle'])

  const input = document.querySelector<HTMLInputElement>('fieldset input[type="search"]')!
  input.value = 'pUZZ'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  expect(genreCheckbox('Adventure')).toBeUndefined()
  expect(genreCheckbox('Puzzle')?.checked).toBe(true)
  expect(document.querySelector('fieldset [role="status"]')?.textContent).toContain('1 sur 3')
  document
    .querySelector<HTMLButtonElement>('button[aria-label="Retirer le genre Adventure"]')!
    .click()
  await expectFirstGame('Jeu 07')
  expect(shownTitles()).toHaveLength(1)
  expect(document.querySelector('main li a[href="/games/game-07"]')).not.toBeNull()

  button(fr.catalog.clearGenres).click()
  await expectFirstGame('Jeu 01')
  expect(shownTitles()).toHaveLength(9)
  expect(new URLSearchParams(location.search).has('genre')).toBe(false)
  expect(searchField().value).toBe('jeu 0')
})

test('restores several genres from the URL and preserves them through pagination and history', async () => {
  mount('/games?q=Jeu&genre=Adventure&genre=Puzzle&page=2')
  await expectFirstGame('Jeu 21')
  expect(shownTitles()).toHaveLength(10)
  expect(genreCheckbox('Adventure')?.checked).toBe(true)
  expect(genreCheckbox('Puzzle')?.checked).toBe(true)
  expect(button(fr.catalog.next).disabled).toBe(true)

  genreCheckbox('Adventure')!.click()
  await expectFirstGame('Jeu 07')
  let params = new URLSearchParams(location.search)
  expect(params.get('page')).toBe('1')
  expect(params.getAll('genre')).toEqual(['Puzzle'])

  history.back()
  await expectFirstGame('Jeu 21')
  button(fr.catalog.previous).click()
  await expectFirstGame('Jeu 01')
  params = new URLSearchParams(location.search)
  expect(params.getAll('genre')).toEqual(['Adventure', 'Puzzle'])
  expect(params.get('q')).toBe('Jeu')

  choose(fr.catalog.sortBy, 'rating')
  await expectFirstGame('Jeu 07')
  button(fr.catalog.clearFilters).click()
  await vi.waitFor(() => expect(location.search).toBe('?page=1'))
  await vi.waitFor(() =>
    expect(document.querySelector('main nav [role="status"]')?.textContent).toContain(
      '45 au total',
    ),
  )
  expect(shownTitles()[0]).toBe('Jeu 07')
  expect(document.querySelector<HTMLSelectElement>('main select')?.value).toBe('rating')
})

test('reports no games for a title and genre that do not match together', async () => {
  mount('/games?q=jeu+07&genre=Adventure')
  await vi.waitFor(() =>
    expect(document.querySelector('main [role="status"]:not(fieldset *)')?.textContent).toContain(
      fr.catalog.noMatches,
    ),
  )
  expect(shownTitles()).toHaveLength(0)
})

test('allows retrying genres independently of the loaded catalogue', async () => {
  const respondGenres = vi
    .fn(() => Response.json({ data: ['Action'] }))
    .mockReturnValueOnce(new Response(null, { status: 503 }))
  mount('/games', catalogueResponse, respondGenres)
  await vi.waitFor(() =>
    expect(document.querySelector('fieldset [role="alert"]')?.textContent).toContain(
      fr.catalog.genresError,
    ),
  )
  await expectFirstGame('Jeu 01')
  button(fr.catalog.retry).click()
  await vi.waitFor(() => expect(genreCheckbox('Action')).toBeDefined())
})

test.each([390, 800])(
  'uses one modal filter panel at %i px and preserves its selection',
  async (width) => {
    const desktop = Object.assign(new EventTarget(), { matches: width >= 1024 })
    const fetchApi = mount('/games?q=Jeu', catalogueResponse, undefined, desktop)
    await vi.waitFor(() => expect(genreCheckbox('Puzzle')).toBeDefined())
    expect(document.querySelector('main aside')).toBeNull()
    const dialog = document.querySelector<HTMLDialogElement>('#catalog-filter-drawer')!
    // jsdom ne simule pas la couche modale native. On simule seulement son état ouvert.
    dialog.showModal = () => {
      dialog.open = true
    }
    dialog.close = () => {
      dialog.open = false
    }
    const trigger = button(`${fr.catalog.filters} (0)`)
    const close = button(fr.profile.close)
    const results = button(fr.catalog.viewResults)

    trigger.click()
    expect(dialog.open).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(close)
    close.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
    expect(document.activeElement).toBe(results)
    results.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    expect(document.activeElement).toBe(close)

    genreCheckbox('Puzzle')!.click()
    await expectFirstGame('Jeu 07')
    results.click()
    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(trigger)
    expect(trigger.textContent).toContain('(1)')
    expect(new URLSearchParams(location.search).get('genre')).toBe('Puzzle')

    trigger.click()
    expect(genreCheckbox('Puzzle')?.checked).toBe(true)
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(trigger)

    trigger.click()
    dialog.querySelector('h2')!.click()
    expect(dialog.open).toBe(true)
    dialog.click()
    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(trigger)

    trigger.click()
    close.click()
    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(trigger)

    trigger.click()
    desktop.matches = true
    desktop.dispatchEvent(new Event('change'))
    expect(dialog.open).toBe(false)
    expect(document.querySelector('main dialog')).toBeNull()
    expect(document.querySelector('main aside fieldset')).not.toBeNull()
    expect(genreCheckbox('Puzzle')?.checked).toBe(true)
    expect(
      fetchApi.mock.calls.filter(([url]) => new URL(url).pathname === '/api/genres'),
    ).toHaveLength(1)
  },
)
