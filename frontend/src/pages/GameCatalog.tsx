import { useSearchParams } from '@solidjs/router'
import { createEffect, createMemo, createResource, For, onCleanup, Show } from 'solid-js'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { GameCard } from '../components/ui/GameCard'
import { BRAND } from '../data/brand'
import { useI18n } from '../i18n'
import { getGamePage } from '../services/games'

const pageButton =
  'border-edge text-foam hover:border-aqua focus-visible:outline-aqua rounded-card min-h-11 border px-4 py-2 text-sm transition enabled:cursor-pointer disabled:opacity-50'

export function GameCatalog() {
  const { locale, t } = useI18n()
  const [params, setParams] = useSearchParams()
  const pageNumber = createMemo(() => {
    const raw = params.page
    const page = typeof raw === 'string' && /^[1-9]\d*$/.test(raw) ? Number(raw) : 1
    return Number.isSafeInteger(page) ? page : 1
  })

  let heading: HTMLHeadingElement | undefined
  let request: AbortController | undefined
  const [gamePage, { refetch }] = createResource(pageNumber, (page) => {
    request?.abort()
    request = new AbortController()
    return getGamePage(page, [], request.signal)
  })
  onCleanup(() => request?.abort())

  const resolvedPage = () => (gamePage.state === 'ready' ? gamePage() : undefined)
  const visiblePage = () => {
    const page = resolvedPage()
    return page && pageNumber() <= page.lastPage ? page : undefined
  }

  createEffect(() => {
    const page = pageNumber()
    const lastPage = resolvedPage()?.lastPage
    if (lastPage !== undefined && page > lastPage) {
      setParams({ page: lastPage }, { replace: true, scroll: false })
    } else if (params.page !== undefined && params.page !== String(page)) {
      setParams({ page }, { replace: true, scroll: false })
    }
  })

  function goToPage(page: number, lastPage: number) {
    if (!Number.isSafeInteger(page) || page < 1 || page > lastPage || page === pageNumber()) return
    heading?.focus()
    setParams({ page })
  }

  createEffect(() => {
    document.title = `${t('catalog.title')} · ${BRAND}`
  })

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

        <Show
          when={gamePage.state !== 'errored'}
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
          <Show
            when={visiblePage()}
            fallback={
              <p class="text-mist mt-8" role="status">
                {t('catalog.loading')}
              </p>
            }
          >
            {(page) => (
              <Show
                when={page().total > 0}
                fallback={<p class="text-mist mt-8">{t('catalog.empty')}</p>}
              >
                <ul class="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 md:gap-x-6 lg:grid-cols-4 xl:grid-cols-5">
                  <For each={page().games}>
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
                      current: page().currentPage.toLocaleString(locale()),
                      last: page().lastPage.toLocaleString(locale()),
                      total: page().total.toLocaleString(locale()),
                    })}
                  </p>
                  <div class="flex flex-wrap items-end justify-center gap-3">
                    <button
                      type="button"
                      class={pageButton}
                      disabled={page().currentPage <= 1}
                      onClick={() => goToPage(page().currentPage - 1, page().lastPage)}
                    >
                      {t('catalog.previous')}
                    </button>
                    <form
                      class="flex items-end gap-2"
                      onSubmit={(event) => {
                        event.preventDefault()
                        const target = Number(new FormData(event.currentTarget).get('page'))
                        goToPage(target, page().lastPage)
                      }}
                    >
                      <label class="text-mist flex flex-col gap-1 text-sm">
                        {t('catalog.choosePage')}
                        <input
                          name="page"
                          type="number"
                          min="1"
                          max={page().lastPage}
                          step="1"
                          required
                          value={page().currentPage}
                          disabled={page().lastPage <= 1}
                          class="border-edge bg-deep text-foam focus-visible:outline-aqua rounded-card min-h-11 w-20 border px-3"
                        />
                      </label>
                      <button type="submit" class={pageButton} disabled={page().lastPage <= 1}>
                        {t('catalog.goToPage')}
                      </button>
                    </form>
                    <button
                      type="button"
                      class={pageButton}
                      disabled={page().currentPage >= page().lastPage}
                      onClick={() => goToPage(page().currentPage + 1, page().lastPage)}
                    >
                      {t('catalog.next')}
                    </button>
                  </div>
                </nav>
              </Show>
            )}
          </Show>
        </Show>
      </main>

      <Footer />
    </>
  )
}
