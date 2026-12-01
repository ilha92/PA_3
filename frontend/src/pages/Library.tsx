import { A } from '@solidjs/router'
import { createEffect, createResource, createSignal, For, Show } from 'solid-js'
import { useAuth } from '../auth'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { GameCard } from '../components/ui/GameCard'
import { useI18n } from '../i18n'
import { getLibrary, STATUSES, type TrackingStatus } from '../services/tracking'

export function Library() {
  const { t } = useI18n()
  const { user, ready } = useAuth()
  const [filter, setFilter] = createSignal<TrackingStatus | undefined>(undefined)

  // On ne charge la bibliothèque que si l'utilisateur est connecté.
  const [entries] = createResource(
    () => (ready() && user() ? { status: filter() } : false),
    (source) => getLibrary(source.status),
  )

  createEffect(() => {
    document.title = t('library.meta')
  })

  const tabClass = (active: boolean) =>
    active
      ? 'border-aqua bg-aqua text-deep rounded-md border px-3 py-1.5 text-sm font-semibold'
      : 'border-edge text-mist hover:border-aqua rounded-md border px-3 py-1.5 text-sm transition'

  return (
    <>
      <Navbar />
      <main class="shell py-28">
        <p class="eyebrow">{t('library.eyebrow')}</p>
        <h1 class="font-display text-heading mt-3 font-semibold">{t('library.title')}</h1>

        <Show
          when={ready() && user()}
          fallback={
            <p class="text-mist mt-8">
              {t('library.signInPrompt')}{' '}
              <A href="/login" class="text-aqua underline">
                {t('rating.signIn')}
              </A>
            </p>
          }
        >
          <div class="mt-8 flex flex-wrap gap-2">
            <button
              type="button"
              class={tabClass(filter() === undefined)}
              onClick={() => setFilter(undefined)}
            >
              {t('library.all')}
            </button>
            <For each={STATUSES}>
              {(status) => (
                <button
                  type="button"
                  class={tabClass(filter() === status)}
                  onClick={() => setFilter(status)}
                >
                  {t(`tracking.status.${status}`)}
                </button>
              )}
            </For>
          </div>

          <Show when={entries.loading}>
            <p class="text-mist/60 mt-8 text-sm" role="status">
              {t('library.loading')}
            </p>
          </Show>
          <Show when={entries.error}>
            <p class="text-sun mt-8 text-sm" role="alert">
              {t('library.error')}
            </p>
          </Show>
          <Show when={entries() && entries()?.length === 0}>
            <p class="text-mist mt-8">{t('library.empty')}</p>
          </Show>

          <ul class="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-5 md:gap-x-8">
            <For each={entries()}>
              {(entry) => (
                <li>
                  <GameCard game={entry.game} />
                  <p class="text-aqua mt-2 text-xs font-medium">
                    {t(`tracking.status.${entry.status}`)}
                  </p>
                  <Show when={entry.review}>
                    <p class="text-mist/70 mt-1 line-clamp-3 text-xs">{entry.review}</p>
                  </Show>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </main>
      <Footer />
    </>
  )
}
