import {
  batch,
  createEffect,
  createMemo,
  createResource,
  createSignal,
  createUniqueId,
  For,
  onCleanup,
  Show,
} from 'solid-js'
import { useI18n } from '../../i18n'
import {
  getGamePage,
  getGenres,
  searchGamesFromApi,
  sortGamesWithTiming,
} from '../../services/games'
import { searchUsersFromApi, type UserSearchPage } from '../../services/users'
import type { SortAlgorithm } from '../../algorithms/sorting'
import type { Game } from '../../types/game'
import { GameCard } from '../ui/GameCard'
import { GameCover } from '../ui/GameCover'
import { SearchField } from '../ui/SearchField'
import { UserResultCard } from './UserResultCard'

type DiscoveryProps = {
  games: Game[]
}

type UserSearchState =
  { status: 'idle' | 'loading' | 'error' } | { status: 'ready'; page: UserSearchPage }

export function Discovery(props: DiscoveryProps) {
  const { locale, t } = useI18n()
  const gamesHeading = createUniqueId()
  const usersHeading = createUniqueId()
  const [query, setQuery] = createSignal('')
  const searchQuery = createMemo(() => query().trim())
  const [userSearch, setUserSearch] = createSignal<UserSearchState>({ status: 'idle' })
  const userResults = () => {
    const search = userSearch()
    return search.status === 'ready' ? search.page : undefined
  }
  const [algorithm, setAlgorithm] = createSignal<SortAlgorithm>('insertion')
  const [selectedGenres, setSelectedGenres] = createSignal<string[]>([])
  const [genreSearch, setGenreSearch] = createSignal('')
  const [genresOpen, setGenresOpen] = createSignal(false)
  const [sortSelected, setSortSelected] = createSignal(false)
  const [loaded, setLoaded] = createSignal<Game[]>([])
  const [results, setResults] = createSignal<Game[]>([])
  const [page, setPage] = createSignal(1)
  const [lastPage, setLastPage] = createSignal(1)
  const [total, setTotal] = createSignal(0)
  const [sortingTime, setSortingTime] = createSignal(0)
  const [isSearching, setIsSearching] = createSignal(false)
  const [searchFailed, setSearchFailed] = createSignal(false)
  const [allGenres] = createResource(getGenres)
  const showResults = () => searchQuery() !== '' || selectedGenres().length > 0 || sortSelected()
  const featured = () => (showResults() ? undefined : props.games[0])
  const rest = () => (showResults() ? results() : props.games.slice(1, 6))
  const noMatches = () =>
    !!searchQuery() &&
    !isSearching() &&
    !searchFailed() &&
    results().length === 0 &&
    userResults()?.users.length === 0
  const genres = () =>
    [...(allGenres() ?? [])].sort((firstGenre, secondGenre) =>
      firstGenre.localeCompare(secondGenre, locale(), { sensitivity: 'base' }),
    )
  const changeGenres = (update: (current: string[]) => string[]) => {
    batch(() => {
      setSelectedGenres(update)
      setPage(1)
    })
  }
  const visibleGenres = () => {
    const searchText = genreSearch().trim().toLocaleLowerCase(locale())
    return searchText
      ? genres().filter((genre) => genre.toLocaleLowerCase(locale()).includes(searchText))
      : genres()
  }
  const featuredRating = () =>
    featured()?.rating?.toLocaleString(locale(), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })

  createEffect(() => {
    const currentQuery = searchQuery()
    const currentGenres = selectedGenres()
    const currentPage = page()

    if (!showResults()) return

    const controller = new AbortController()
    setIsSearching(true)
    setSearchFailed(false)
    if (currentPage === 1) {
      setLoaded([])
      setLastPage(1)
    }

    const request = currentQuery
      ? searchGamesFromApi(currentQuery, currentPage, currentGenres, controller.signal)
      : getGamePage(currentPage, currentGenres, controller.signal)

    request
      .then((result) => {
        if (controller.signal.aborted) return
        setLoaded((current) => (currentPage === 1 ? result.games : [...current, ...result.games]))
        setTotal(result.total)
        setLastPage(result.lastPage)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoaded([])
          setSearchFailed(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsSearching(false)
      })

    onCleanup(() => controller.abort())
  })

  createEffect(() => {
    const currentQuery = searchQuery()
    if (!currentQuery) {
      setUserSearch({ status: 'idle' })
      return
    }

    const controller = new AbortController()
    onCleanup(() => controller.abort())
    setUserSearch({ status: 'loading' })

    searchUsersFromApi(currentQuery, 1, controller.signal)
      .then((page) => {
        if (!controller.signal.aborted) setUserSearch({ status: 'ready', page })
      })
      .catch(() => {
        if (!controller.signal.aborted) setUserSearch({ status: 'error' })
      })
  })

  createEffect(() => {
    // Le temps affiché est une moyenne sur plusieurs tris (voir sortGamesWithTiming).
    const sorted = sortGamesWithTiming(loaded(), algorithm(), locale())
    setSortingTime(sorted.duration)
    setResults(sorted.games)
  })

  return (
    <section class="shell py-24 md:py-32">
      <header class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p class="eyebrow">{t('discovery.eyebrow')}</p>
          <h2 class="font-display text-heading mt-5 max-w-xl font-semibold text-balance">
            {t('discovery.title')}
          </h2>
        </div>
        <p class="text-mist max-w-xs text-sm/relaxed">{t('discovery.lead')}</p>
      </header>

      <div class="mt-8 grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem_16rem] md:items-end">
        <SearchField
          label={t('discovery.unifiedSearchLabel')}
          value={query()}
          onInput={(value) => {
            batch(() => {
              if (value.trim() !== searchQuery()) setPage(1)
              setQuery(value)
            })
          }}
          placeholder={t('discovery.unifiedSearchPlaceholder')}
          inputClass="bg-deep border-edge focus:border-aqua mt-2 w-full rounded-md border px-4 py-3 transition outline-none"
        />
        <div>
          <span class="text-mist block text-sm font-medium">{t('discovery.chooseGenres')}</span>
          <button
            type="button"
            aria-expanded={genresOpen()}
            aria-controls="genre-options"
            onClick={() => setGenresOpen(!genresOpen())}
            class="bg-deep border-edge focus:border-aqua mt-2 flex w-full items-center justify-between rounded-md border px-4 py-3 text-left transition outline-none"
          >
            <span>
              {t('discovery.chooseGenres')}
              <Show when={selectedGenres().length > 0}>
                <span class="text-mist/60 ml-2">({selectedGenres().length})</span>
              </Show>
            </span>
            <span class="text-mist/60" aria-hidden="true">
              {genresOpen() ? '−' : '+'}
            </span>
          </button>
        </div>
        <label class="text-mist block text-sm font-medium">
          {t('discovery.sortAlgorithm')}
          <select
            value={algorithm()}
            onChange={(event) => {
              setAlgorithm(event.currentTarget.value as SortAlgorithm)
              setSortSelected(true)
            }}
            class="bg-deep border-edge focus:border-aqua mt-2 w-full rounded-md border px-4 py-3 transition outline-none"
          >
            <option value="insertion">{t('discovery.insertionSort')}</option>
            <option value="quick">{t('discovery.quickSort')}</option>
            <option value="merge">{t('discovery.mergeSort')}</option>
          </select>
        </label>
      </div>

      <Show when={genresOpen()}>
        <fieldset id="genre-options" class="bg-deep border-edge mt-3 rounded-md border p-4">
          <legend class="sr-only">{t('discovery.chooseGenres')}</legend>
          <label class="sr-only" for="genre-search">
            {t('discovery.searchGenre')}
          </label>
          <input
            id="genre-search"
            type="search"
            value={genreSearch()}
            onInput={(event) => setGenreSearch(event.currentTarget.value)}
            placeholder={t('discovery.searchGenre')}
            class="bg-deep border-edge focus:border-aqua w-full rounded-md border px-3 py-2 text-sm transition outline-none"
          />

          <Show when={selectedGenres().length > 0}>
            <div class="mt-3 flex flex-wrap items-center gap-2">
              <For each={selectedGenres()}>
                {(genre) => (
                  <button
                    type="button"
                    onClick={() =>
                      changeGenres((current) => current.filter((selected) => selected !== genre))
                    }
                    aria-label={t('discovery.removeGenre', { genre })}
                    class="border-edge text-mist hover:border-aqua inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs transition"
                  >
                    {genre}
                    <span class="text-mist/60" aria-hidden="true">
                      ×
                    </span>
                  </button>
                )}
              </For>
              <button
                type="button"
                onClick={() => changeGenres(() => [])}
                class="text-aqua px-1 text-xs underline"
              >
                {t('discovery.clearGenres')}
              </button>
            </div>
          </Show>

          <p class="text-mist/60 mt-3 text-xs" aria-live="polite">
            {t('discovery.genreCount', { count: visibleGenres().length })}
          </p>
          <div class="mt-2 max-h-56 overflow-y-auto pr-2">
            <Show
              when={visibleGenres().length > 0}
              fallback={<p class="text-mist/60 py-3 text-sm">{t('discovery.noGenreMatches')}</p>}
            >
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                <For each={visibleGenres()}>
                  {(genre) => (
                    <label class="text-mist flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedGenres().includes(genre)}
                        onChange={(event) => {
                          const isSelected = event.currentTarget.checked
                          changeGenres((current) =>
                            isSelected
                              ? [...current, genre]
                              : current.filter((selected) => selected !== genre),
                          )
                        }}
                        class="accent-aqua size-4 shrink-0"
                      />
                      <span>{genre}</span>
                    </label>
                  )}
                </For>
              </div>
            </Show>
          </div>
        </fieldset>
      </Show>

      <Show when={featured()}>
        {(game) => (
          <article
            class="panel feature mt-14 grid gap-8 p-6 sm:grid-cols-[minmax(0,17rem)_1fr] sm:items-center md:gap-12 md:p-12"
            style={{ '--feature-art': `url(${game().backgroundUrl ?? game().coverUrl})` }}
          >
            <div class="shadow-cover rounded-card overflow-hidden">
              <GameCover game={game()} eager />
            </div>

            <div>
              <p class="eyebrow">{t('discovery.featured')}</p>
              <h3 class="font-display text-heading mt-4 font-semibold">{game().title}</h3>
              <p class="text-mist/70 mt-2 text-xs">
                {t('discovery.releasedIn', { year: game().releaseYear })} · {game().developer}
              </p>
              <p class="text-mist mt-5 max-w-prose text-sm/relaxed">{game().summary}</p>

              <div class="mt-6 flex flex-wrap items-center gap-2">
                <For each={game().genres}>
                  {(genre) => (
                    <span class="border-edge rounded-pill text-mist border px-3 py-1 text-xs">
                      {genre}
                    </span>
                  )}
                </For>
                <Show when={featuredRating()}>
                  <span class="text-aqua ml-1 text-sm font-medium">
                    ★ {featuredRating()}
                    <span class="text-mist/60 ml-2 text-xs">{t('discovery.ratingLabel')}</span>
                  </span>
                </Show>
              </div>
            </div>
          </article>
        )}
      </Show>

      <Show when={noMatches()}>
        <p class="text-mist mt-8" role="status">
          {t('discovery.noMatches')}
        </p>
      </Show>

      <section aria-labelledby={searchQuery() ? gamesHeading : undefined}>
        <Show when={searchQuery()}>
          <h3 id={gamesHeading} class="font-display mt-10 text-xl font-semibold">
            {t('discovery.gamesHeading')}
          </h3>
        </Show>
        <Show when={showResults()}>
          <Show when={isSearching()}>
            <p class="text-mist mt-3 text-sm" role="status">
              {t('discovery.gamesLoading')}
            </p>
          </Show>
          <Show when={!isSearching() && !searchFailed() && results().length > 0}>
            <p class="text-mist mt-3 text-sm" role="status">
              {t('discovery.resultCount', { count: total() })}
            </p>
          </Show>
          <Show when={!isSearching() && results().length > 1}>
            <p class="text-mist/60 mt-1 text-sm" aria-live="polite">
              {t('discovery.sortDuration', {
                duration: sortingTime().toFixed(3),
                count: results().length,
              })}
            </p>
          </Show>
        </Show>
        <Show when={rest().length > 0}>
          <ul
            class="shelf grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-5 md:gap-x-8"
            classList={{ 'mt-6': !!searchQuery(), 'mt-16': !searchQuery() }}
          >
            <For each={rest()}>
              {(game, index) => (
                <li>
                  <GameCard game={game} index={index() + (showResults() ? 1 : 2)} />
                </li>
              )}
            </For>
          </ul>
        </Show>

        <Show when={showResults() && !searchFailed() && page() < lastPage()}>
          <div class="mt-12 text-center">
            <button
              type="button"
              disabled={isSearching()}
              onClick={() => setPage(page() + 1)}
              class="border-edge text-mist hover:border-aqua rounded-md border px-5 py-2.5 text-sm transition disabled:opacity-50"
            >
              {isSearching() ? t('discovery.searching') : t('discovery.loadMore')}
            </button>
          </div>
        </Show>

        <Show
          when={
            showResults() &&
            !isSearching() &&
            !searchFailed() &&
            results().length === 0 &&
            !noMatches()
          }
        >
          <p class="text-mist mt-3 text-sm" role="status">
            {t('discovery.noResults')}
          </p>
        </Show>
        <Show when={showResults() && searchFailed()}>
          <p class="text-sun mt-3 text-sm" role="alert">
            {t('discovery.gamesError')}
          </p>
        </Show>
      </section>

      <Show when={searchQuery()}>
        <section class="mt-10" aria-labelledby={usersHeading}>
          <h3 id={usersHeading} class="font-display text-xl font-semibold">
            {t('discovery.usersHeading')}
          </h3>
          <Show when={userSearch().status === 'loading'}>
            <p class="text-mist mt-3 text-sm" role="status">
              {t('discovery.usersLoading')}
            </p>
          </Show>
          <Show when={userSearch().status === 'error'}>
            <p class="text-sun mt-3 text-sm" role="alert">
              {t('discovery.usersError')}
            </p>
          </Show>
          <Show when={userResults()}>
            {(result) => (
              <Show
                when={result().users.length > 0}
                fallback={
                  <Show when={!noMatches()}>
                    <p class="text-mist mt-3 text-sm" role="status">
                      {t('discovery.noUsers')}
                    </p>
                  </Show>
                }
              >
                <ul class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <For each={result().users}>
                    {(user) => (
                      <li class="min-w-0">
                        <UserResultCard user={user} />
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            )}
          </Show>
        </section>
      </Show>
    </section>
  )
}
