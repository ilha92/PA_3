import { createResource, createSignal, For, Show } from 'solid-js'
import { useI18n } from '../../i18n'
import { getLibrary, STATUSES, type TrackingStatus } from '../../services/tracking'
import { GameCard } from '../ui/GameCard'

export function ProfileLibrary(props: { userId: string; editable: boolean }) {
  const { t } = useI18n()
  const [filter, setFilter] = createSignal<TrackingStatus | undefined>(undefined)
  const [entries] = createResource(
    () => ({ userId: props.userId, status: filter() }),
    (source) => getLibrary(source.userId, source.status),
  )
  const list = () => (entries.error ? [] : (entries() ?? []))

  const tabClass = (active: boolean) =>
    active
      ? 'border-aqua bg-aqua text-deep cursor-pointer rounded-md border px-3 py-1.5 text-sm font-semibold'
      : 'border-edge text-mist hover:border-aqua cursor-pointer rounded-md border px-3 py-1.5 text-sm transition'

  return (
    <section aria-labelledby="profile-games-title" class="shell mt-24">
      <h2 id="profile-games-title" class="eyebrow border-edge border-b pb-3">
        {t('profile.gamesTitle')}
      </h2>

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
      <Show when={entries.state === 'ready' && list().length === 0}>
        <p class="text-mist mt-8">{t(props.editable ? 'library.empty' : 'library.emptyPublic')}</p>
      </Show>

      <ul class="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-5 md:gap-x-8">
        <For each={list()}>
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
    </section>
  )
}
