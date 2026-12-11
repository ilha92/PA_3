import { createResource, createSignal, For, Show } from 'solid-js'
import { useI18n } from '../../i18n'
import { getGenres } from '../../services/games'
import { SearchField } from './SearchField'

type CatalogGenreFilterProps = {
  selected: string[]
  onChange: (genres: string[]) => void
}

export function CatalogGenreFilter(props: CatalogGenreFilterProps) {
  const { locale, t } = useI18n()
  const [genres, { refetch }] = createResource(getGenres)
  const [query, setQuery] = createSignal('')
  const available = () => (genres.state === 'ready' ? genres() : undefined)
  const visible = () => {
    const search = query().trim().toLocaleLowerCase(locale())
    return available()?.filter((genre) => genre.toLocaleLowerCase(locale()).includes(search)) ?? []
  }
  const remove = (genre: string) => props.onChange(props.selected.filter((item) => item !== genre))

  return (
    <fieldset class="border-edge bg-deep rounded-card min-w-0 border p-4">
      <legend class="text-foam px-2 text-sm font-medium">{t('discovery.chooseGenres')}</legend>
      <div class="max-w-xl">
        <SearchField
          label={t('discovery.searchGenre')}
          placeholder={t('discovery.searchGenre')}
          inputClass="border-edge bg-deep text-foam focus:border-aqua rounded-card mt-2 w-full border px-4 py-2 text-sm outline-none"
          value={query()}
          onInput={setQuery}
        />
      </div>

      <Show when={props.selected.length > 0}>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <For each={props.selected}>
            {(genre) => (
              <button
                type="button"
                aria-label={t('discovery.removeGenre', { genre })}
                class="border-edge text-mist hover:border-aqua rounded-card inline-flex items-center gap-2 border px-3 py-2 text-sm"
                onClick={() => remove(genre)}
              >
                {genre}
                <span aria-hidden="true">×</span>
              </button>
            )}
          </For>
          <button
            type="button"
            class="text-aqua p-2 text-sm underline"
            onClick={() => props.onChange([])}
          >
            {t('catalog.clearGenres')}
          </button>
        </div>
      </Show>

      <Show when={genres.loading}>
        <p class="text-mist mt-3 text-sm" role="status">
          {t('catalog.genresLoading')}
        </p>
      </Show>
      <Show when={genres.state === 'errored'}>
        <div class="mt-3">
          <p class="text-mist text-sm" role="alert">
            {t('catalog.genresError')}
          </p>
          <button
            type="button"
            class="text-aqua py-2 text-sm underline"
            onClick={() => void refetch()}
          >
            {t('catalog.retry')}
          </button>
        </div>
      </Show>
      <Show when={available()}>
        {(list) => (
          <>
            <p class="text-mist mt-3 text-sm" role="status">
              {t('catalog.genreStatus', {
                visible: visible().length.toLocaleString(locale()),
                total: list().length.toLocaleString(locale()),
                selected: props.selected.length.toLocaleString(locale()),
              })}
            </p>
            <Show
              when={visible().length > 0}
              fallback={<p class="text-mist mt-2 text-sm">{t('discovery.noGenreMatches')}</p>}
            >
              <div class="mt-2 grid max-h-56 overflow-y-auto overscroll-contain">
                <For each={visible()}>
                  {(genre) => (
                    <label class="text-mist flex cursor-pointer items-center gap-2 py-2 text-sm wrap-break-word">
                      <input
                        type="checkbox"
                        checked={props.selected.includes(genre)}
                        onChange={(event) => {
                          if (event.currentTarget.checked)
                            props.onChange([...props.selected, genre])
                          else remove(genre)
                        }}
                        class="accent-aqua size-4 shrink-0"
                      />
                      <span class="min-w-0">{genre}</span>
                    </label>
                  )}
                </For>
              </div>
            </Show>
          </>
        )}
      </Show>
    </fieldset>
  )
}
