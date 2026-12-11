import { useSearchParams } from '@solidjs/router'
import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  onCleanup,
  onMount,
  Show,
} from 'solid-js'
import { DEFAULT_ORDER, type SortCriterion, type SortOrder } from '../algorithms/compareGames'
import type { SortAlgorithm } from '../algorithms/sorting'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { CatalogGenreFilter } from '../components/ui/CatalogGenreFilter'
import { GameCard } from '../components/ui/GameCard'
import { SearchField } from '../components/ui/SearchField'
import { BRAND } from '../data/brand'
import { useI18n } from '../i18n'
import { getAllGames, sortGamesWithTiming, type TimedSort } from '../services/games'

const pageButton =
  'border-edge text-foam hover:border-aqua focus-visible:outline-aqua rounded-card min-h-11 border px-4 py-2 text-sm transition enabled:cursor-pointer disabled:opacity-50'

const selectClass =
  'bg-deep border-edge text-foam focus:border-aqua rounded-card mt-2 w-full border px-4 py-3 text-sm transition outline-none'

// Nombre de jeux affichés par page (le découpage se fait dans le navigateur).
const PAGE_SIZE = 20

export function GameCatalog() {
  const { locale, t } = useI18n()
  const [params, setParams] = useSearchParams()
  const searchText = () => (typeof params.q === 'string' ? params.q : '')
  const searchQuery = createMemo(() => searchText().trim().toLocaleLowerCase(locale()))
  const selectedGenres = createMemo(() => {
    const raw = params.genre
    return [...new Set((typeof raw === 'string' ? [raw] : (raw ?? [])).filter(Boolean))]
  })
  const pageNumber = createMemo(() => {
    const raw = params.page
    const page = typeof raw === 'string' && /^[1-9]\d*$/.test(raw) ? Number(raw) : 1
    return Number.isSafeInteger(page) ? page : 1
  })

  let heading: HTMLHeadingElement | undefined
  let filterTrigger: HTMLButtonElement | undefined
  let filterDialog: HTMLDialogElement | undefined
  let closeFilterButton: HTMLButtonElement | undefined
  const [desktopFilters, setDesktopFilters] = createSignal(false)
  const [filtersOpen, setFiltersOpen] = createSignal(false)

  onMount(() => {
    const desktop = window.matchMedia('(min-width: 64rem)')
    const updateLayout = () => {
      if (desktop.matches && filterDialog?.open) {
        closeFilters()
        heading?.focus({ preventScroll: true })
      }
      setDesktopFilters(desktop.matches)
    }
    updateLayout()
    desktop.addEventListener('change', updateLayout)
    onCleanup(() => desktop.removeEventListener('change', updateLayout))
  })

  function openFilters() {
    filterDialog?.showModal()
    setFiltersOpen(true)
    closeFilterButton?.focus()
  }

  function closeFilters() {
    filterDialog?.close()
    setFiltersOpen(false)
    filterTrigger?.focus({ preventScroll: true })
  }

  function keepFilterFocus(event: KeyboardEvent) {
    if (event.key !== 'Tab') return
    const dialog = event.currentTarget as HTMLDialogElement
    const controls = dialog.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled)',
    )
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault()
      const target = event.shiftKey ? last : first
      target?.focus()
    }
  }

  // Tout le catalogue, téléchargé une seule fois.
  const [allGames, { refetch }] = createResource(getAllGames)

  // Les choix de tri : critère, ordre et algorithme du cours.
  const [criterion, setCriterion] = createSignal<SortCriterion>('title')
  const [order, setOrder] = createSignal<SortOrder>('asc')
  const [algorithm, setAlgorithm] = createSignal<SortAlgorithm>('merge')
  const [sorted, setSorted] = createSignal<TimedSort>()
  const [sorting, setSorting] = createSignal(false)

  // La recherche et le tri s'appliquent au catalogue complet avant le découpage en pages.
  createEffect(() => {
    // On attend que le catalogue soit chargé (lire une ressource en erreur relancerait l'erreur).
    if (allGames.state !== 'ready') return
    const games = allGames()

    const currentCriterion = criterion()
    const currentOrder = order()
    const currentAlgorithm = algorithm()
    const currentLocale = locale()
    const query = searchQuery()
    const genres = new Set(selectedGenres())

    setSorting(true)
    // Petit délai pour que « Tri en cours… » s'affiche avant que le tri ne bloque la page.
    const timer = setTimeout(() => {
      const matches =
        query || genres.size > 0
          ? games.filter(
              (game) =>
                (!query || game.title.toLocaleLowerCase(currentLocale).includes(query)) &&
                (genres.size === 0 || game.genres.some((genre) => genres.has(genre))),
            )
          : games
      setSorted(
        sortGamesWithTiming(
          matches,
          currentAlgorithm,
          currentLocale,
          currentCriterion,
          currentOrder,
        ),
      )
      setSorting(false)
    }, 30)
    onCleanup(() => clearTimeout(timer))
  })

  const total = () => sorted()?.games.length ?? 0
  const lastPage = () => Math.max(1, Math.ceil(total() / PAGE_SIZE))
  const visibleGames = () => {
    const start = (pageNumber() - 1) * PAGE_SIZE
    return sorted()?.games.slice(start, start + PAGE_SIZE) ?? []
  }

  // Corrige les adresses invalides (?page=oops, ?page=99…) une fois le catalogue trié.
  createEffect(() => {
    if (sorting() || !sorted()) return
    const page = pageNumber()
    if (page > lastPage()) {
      setParams({ page: lastPage() }, { replace: true, scroll: false })
    } else if (params.page !== undefined && params.page !== String(page)) {
      setParams({ page }, { replace: true, scroll: false })
    }
  })

  function changeSearch(value: string) {
    if (value === searchText()) return
    setParams({ q: value || null, page: 1 }, { replace: true, scroll: false })
  }

  function goToPage(page: number) {
    if (!Number.isSafeInteger(page) || page < 1 || page > lastPage() || page === pageNumber())
      return
    heading?.focus()
    setParams({ page })
  }

  // Un nouveau tri repart de la première page.
  function changeSort(update: () => void) {
    update()
    setParams({ page: 1 }, { scroll: false })
  }

  const algorithmName = () =>
    t(
      algorithm() === 'insertion'
        ? 'discovery.insertionSort'
        : algorithm() === 'quick'
          ? 'discovery.quickSort'
          : 'discovery.mergeSort',
    )

  createEffect(() => {
    document.title = `${t('catalog.title')} · ${BRAND}`
  })

  const genreFilter = (
    <CatalogGenreFilter
      selected={selectedGenres()}
      onChange={(genres) => setParams({ genre: genres, page: 1 }, { scroll: false })}
    />
  )

  const clearFilters = () => setParams({ q: null, genre: null, page: 1 }, { scroll: false })
  const clearFiltersButton = () => (
    <Show when={searchText() || selectedGenres().length > 0}>
      <button type="button" class={pageButton} onClick={clearFilters}>
        {t('catalog.clearFilters')}
      </button>
    </Show>
  )

  return (
    <>
      <a
        href="#main"
        class="bg-aqua text-deep rounded-card sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2"
      >
        {t('common.skipToContent')}
      </a>

      <Navbar />

      <main id="main" class="shell py-24 md:py-32">
        <h1 ref={heading} tabindex="-1" class="font-display text-heading font-semibold">
          {t('catalog.title')}
        </h1>

        <div class="mt-8 grid items-start gap-8 lg:grid-cols-[auto_minmax(0,1fr)]">
          <Show
            when={desktopFilters()}
            fallback={
              <dialog
                ref={filterDialog}
                id="catalog-filter-drawer"
                aria-labelledby="catalog-filter-title"
                class="bg-deep text-foam backdrop:bg-deep/80 fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-80 max-w-9/10 overflow-y-auto overscroll-contain lg:hidden"
                onCancel={(event) => {
                  event.preventDefault()
                  closeFilters()
                }}
                onClick={(event) => {
                  if (event.target === event.currentTarget) closeFilters()
                }}
                onKeyDown={keepFilterFocus}
              >
                <div class="flex min-h-full flex-col gap-4 p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="catalog-filter-title" class="font-display text-xl font-semibold">
                      {t('catalog.filters')}
                    </h2>
                    <button
                      ref={closeFilterButton}
                      type="button"
                      class={pageButton}
                      onClick={closeFilters}
                    >
                      {t('profile.close')}
                    </button>
                  </div>
                  {genreFilter}
                  <div class="mt-auto flex flex-wrap gap-2">
                    {clearFiltersButton()}
                    <button type="button" class={pageButton} onClick={closeFilters}>
                      {t('catalog.viewResults')}
                    </button>
                  </div>
                </div>
              </dialog>
            }
          >
            <aside aria-label={t('catalog.filters')} class="grid w-64 gap-4 lg:sticky lg:top-20">
              {genreFilter}
              {clearFiltersButton()}
            </aside>
          </Show>
          <div class="min-w-0">
            <div class="flex flex-wrap items-end gap-4">
              <div class="w-full max-w-xl sm:flex-1">
                <SearchField
                  label={t('discovery.searchLabel')}
                  placeholder={t('discovery.searchPlaceholder')}
                  inputClass={selectClass}
                  value={searchText()}
                  onInput={changeSearch}
                />
              </div>
              <Show when={!desktopFilters()}>
                <button
                  ref={filterTrigger}
                  type="button"
                  class={`${pageButton} lg:hidden`}
                  aria-controls="catalog-filter-drawer"
                  aria-haspopup="dialog"
                  aria-expanded={filtersOpen()}
                  onClick={openFilters}
                >
                  {t('catalog.filters')} ({selectedGenres().length.toLocaleString(locale())})
                </button>
              </Show>
            </div>

            <Show
              when={!allGames.error}
              fallback={
                <div class="mt-8">
                  <p class="text-mist" role="alert">
                    {t('catalog.requestError')}
                  </p>
                  <button
                    type="button"
                    class={`mt-4 ${pageButton}`}
                    onClick={() => {
                      heading?.focus()
                      void refetch()
                    }}
                  >
                    {t('catalog.retry')}
                  </button>
                </div>
              }
            >
              <div class="mt-8 grid gap-4 sm:grid-cols-3">
                <label class="text-mist block text-sm font-medium">
                  {t('catalog.sortBy')}
                  <select
                    class={selectClass}
                    value={criterion()}
                    onChange={(event) => {
                      const next = event.currentTarget.value as SortCriterion
                      // Chaque critère a son sens le plus utile (meilleure note d'abord, plus récent d'abord…).
                      changeSort(() => {
                        setCriterion(next)
                        setOrder(DEFAULT_ORDER[next])
                      })
                    }}
                  >
                    <option value="title">{t('catalog.sortTitle')}</option>
                    <option value="rating">{t('catalog.sortRating')}</option>
                    <option value="year">{t('catalog.sortYear')}</option>
                  </select>
                </label>

                <label class="text-mist block text-sm font-medium">
                  {t('catalog.sortOrder')}
                  <select
                    class={selectClass}
                    value={order()}
                    onChange={(event) => {
                      const next = event.currentTarget.value as SortOrder
                      changeSort(() => setOrder(next))
                    }}
                  >
                    <option value="asc">{t('catalog.ascending')}</option>
                    <option value="desc">{t('catalog.descending')}</option>
                  </select>
                </label>

                <label class="text-mist block text-sm font-medium">
                  {t('discovery.sortAlgorithm')}
                  <select
                    class={selectClass}
                    value={algorithm()}
                    onChange={(event) => {
                      const next = event.currentTarget.value as SortAlgorithm
                      changeSort(() => setAlgorithm(next))
                    }}
                  >
                    <option value="insertion">{t('discovery.insertionSort')}</option>
                    <option value="quick">{t('discovery.quickSort')}</option>
                    <option value="merge">{t('discovery.mergeSort')}</option>
                  </select>
                </label>
              </div>

              <Show
                when={sorted() && !sorting()}
                fallback={
                  <p class="text-mist mt-8" role="status">
                    {allGames.loading ? t('catalog.loading') : t('catalog.sorting')}
                  </p>
                }
              >
                <Show
                  when={total() > 0}
                  fallback={
                    <p class="text-mist mt-8" role="status">
                      {t(
                        searchQuery() || selectedGenres().length > 0
                          ? 'catalog.noMatches'
                          : 'catalog.empty',
                      )}
                    </p>
                  }
                >
                  <p class="text-mist/70 mt-4 text-sm" aria-live="polite">
                    {t('catalog.sortStats', {
                      algorithm: algorithmName(),
                      count: total().toLocaleString(locale()),
                      duration: (sorted()?.duration ?? 0).toLocaleString(locale(), {
                        minimumFractionDigits: 3,
                        maximumFractionDigits: 3,
                      }),
                      comparisons: (sorted()?.comparisons ?? 0).toLocaleString(locale()),
                    })}
                  </p>

                  <ul class="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
                    <For each={visibleGames()}>
                      {(game) => (
                        <li class="min-w-0 wrap-break-word">
                          <GameCard game={game} />
                        </li>
                      )}
                    </For>
                  </ul>

                  <nav
                    aria-label={t('catalog.pagination')}
                    class="mt-12 flex flex-col items-center gap-4"
                  >
                    <p class="text-mist text-sm" role="status">
                      {t('catalog.pageStatus', {
                        current: pageNumber().toLocaleString(locale()),
                        last: lastPage().toLocaleString(locale()),
                        total: total().toLocaleString(locale()),
                      })}
                    </p>
                    <div class="flex flex-wrap items-end justify-center gap-3">
                      <button
                        type="button"
                        class={pageButton}
                        disabled={pageNumber() <= 1}
                        onClick={() => goToPage(pageNumber() - 1)}
                      >
                        {t('catalog.previous')}
                      </button>
                      <form
                        class="flex items-end gap-2"
                        onSubmit={(event) => {
                          event.preventDefault()
                          goToPage(Number(new FormData(event.currentTarget).get('page')))
                        }}
                      >
                        <label class="text-mist flex flex-col gap-1 text-sm">
                          {t('catalog.choosePage')}
                          <input
                            name="page"
                            type="number"
                            min="1"
                            max={lastPage()}
                            step="1"
                            required
                            value={pageNumber()}
                            disabled={lastPage() <= 1}
                            class="border-edge bg-deep text-foam focus-visible:outline-aqua rounded-card min-h-11 w-20 border px-3"
                          />
                        </label>
                        <button type="submit" class={pageButton} disabled={lastPage() <= 1}>
                          {t('catalog.goToPage')}
                        </button>
                      </form>
                      <button
                        type="button"
                        class={pageButton}
                        disabled={pageNumber() >= lastPage()}
                        onClick={() => goToPage(pageNumber() + 1)}
                      >
                        {t('catalog.next')}
                      </button>
                    </div>
                  </nav>
                </Show>
              </Show>
            </Show>
          </div>
        </div>
      </main>

      <Footer />
    </>
  )
}
