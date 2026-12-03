import { createEffect, createResource, createSignal, For, Show } from 'solid-js'
import { useI18n } from '../../i18n'
import { searchGamesFromApi } from '../../services/games'
import { FALLBACK_COVER, type Game } from '../../types/game'

type FavoritePickerProps = {
  open: boolean
  /** Id des jeux deja favoris, masques des resultats. */
  exclude: string[]
  onPick: (game: Game) => void
  onClose: () => void
}

export function FavoritePicker(props: FavoritePickerProps) {
  const { t } = useI18n()
  const [query, setQuery] = createSignal('')
  const [results] = createResource(
    () => (query().length >= 2 ? query() : false),
    async (search) => (await searchGamesFromApi(search)).games,
  )
  const games = () => (results.error ? [] : (results() ?? []))
  let dialog!: HTMLDialogElement
  let timer: number | undefined

  createEffect(() => {
    if (props.open) dialog.showModal()
    else dialog.close()
  })

  return (
    <dialog
      ref={dialog}
      onClose={() => props.onClose()}
      aria-labelledby="favorite-picker-title"
      class="bg-night border-edge text-foam rounded-panel backdrop:bg-deep/80 m-auto w-[min(36rem,calc(100%-2rem))] border p-6 backdrop:backdrop-blur-sm"
    >
      <div class="flex items-center justify-between gap-4">
        <h2 id="favorite-picker-title" class="font-display text-xl font-semibold">
          {t('profile.pickTitle')}
        </h2>
        <button
          type="button"
          class="text-mist hover:text-aqua cursor-pointer text-sm underline transition-colors"
          onClick={() => dialog.close()}
        >
          {t('profile.close')}
        </button>
      </div>

      <label for="favorite-search" class="sr-only">
        {t('discovery.searchLabel')}
      </label>
      <input
        id="favorite-search"
        type="search"
        autofocus
        placeholder={t('discovery.searchPlaceholder')}
        class="bg-glass border-edge focus:border-aqua mt-5 w-full rounded-md border px-4 py-2.5 text-sm outline-none"
        onInput={(event) => {
          const value = event.currentTarget.value.trim()
          clearTimeout(timer)
          timer = window.setTimeout(() => setQuery(value), 250)
        }}
      />

      <Show when={results.loading}>
        <p role="status" class="text-mist/70 mt-4 text-sm">
          {t('discovery.searching')}
        </p>
      </Show>
      <Show when={results.error}>
        <p role="alert" class="text-sun mt-4 text-sm">
          {t('discovery.searchError')}
        </p>
      </Show>
      <Show when={results.state === 'ready' && games().length === 0}>
        <p class="text-mist mt-4 text-sm">{t('discovery.noResults')}</p>
      </Show>

      <ul class="mt-4 max-h-[50vh] overflow-y-auto">
        <For each={games().filter((game) => !props.exclude.includes(game.id))}>
          {(game) => (
            <li>
              <button
                type="button"
                class="hover:bg-glass focus-visible:bg-glass flex w-full cursor-pointer items-center gap-4 rounded-md p-2 text-left transition-colors"
                onClick={() => {
                  props.onPick(game)
                  dialog.close()
                }}
              >
                <img
                  src={game.coverUrl || FALLBACK_COVER}
                  alt=""
                  loading="lazy"
                  class="aspect-[3/4] w-10 shrink-0 rounded object-cover"
                />
                <span>
                  <span class="block font-medium">{game.title}</span>
                  <span class="text-mist text-xs">
                    {game.releaseYear} · {game.developer}
                  </span>
                </span>
              </button>
            </li>
          )}
        </For>
      </ul>
    </dialog>
  )
}
