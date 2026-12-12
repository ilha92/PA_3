import { A } from '@solidjs/router'
import { For, Show } from 'solid-js'
import { useI18n } from '../../i18n'
import type { Profile } from '../../services/profile'
import { GameCover } from '../ui/GameCover'
import { ProfileLibrary } from './ProfileLibrary'

type ProfileSectionsProps = {
  profile: Profile
  busy?: boolean
  onAddFavorite?: () => void
  onRemoveFavorite?: (id: string) => void
}

const SECTION_TITLE = 'eyebrow border-edge border-b pb-3'
const COVER_LINK =
  'rounded-card border-edge/60 shadow-cover hover:border-aqua/60 hover:shadow-glow block overflow-hidden border transition duration-500 hover:-translate-y-2'

export function ProfileSections(props: ProfileSectionsProps) {
  const { locale, t } = useI18n()
  const editable = () => Boolean(props.onAddFavorite)
  const slots = () => (editable() ? [0, 1, 2, 3] : props.profile.favorites.map((_, index) => index))
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })

  return (
    <>
      <Show when={slots().length > 0}>
        <section aria-labelledby="profile-favorites-title" class="shell mt-20">
          <h2 id="profile-favorites-title" class={SECTION_TITLE}>
            {t('profile.favoritesTitle')}
          </h2>
          <ol class="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            <For each={slots()}>
              {(slot) => (
                <li class="group relative">
                  <span
                    aria-hidden="true"
                    class="font-display text-aqua bg-deep border-edge absolute -top-3 -left-3 z-10 rounded-md border px-2 py-1 text-xs font-bold"
                  >
                    {String(slot + 1).padStart(2, '0')}
                  </span>
                  <Show
                    when={props.profile.favorites[slot]}
                    fallback={
                      <button
                        type="button"
                        disabled={props.busy}
                        onClick={() => props.onAddFavorite?.()}
                        class="rounded-card border-edge text-mist hover:border-aqua hover:text-aqua grid aspect-[3/4] w-full cursor-pointer place-items-center border border-dashed transition-colors"
                      >
                        <span class="flex flex-col items-center gap-2 text-xs">
                          <span aria-hidden="true" class="font-display text-3xl">
                            +
                          </span>
                          {t('profile.addFavorite')}
                        </span>
                      </button>
                    }
                  >
                    {(game) => (
                      <>
                        <A href={`/games/${game().slug}`} class={COVER_LINK}>
                          <GameCover game={game()} />
                        </A>
                        <Show when={props.onRemoveFavorite}>
                          {(remove) => (
                            <button
                              type="button"
                              disabled={props.busy}
                              aria-label={t('profile.removeFavorite', { game: game().title })}
                              onClick={() => remove()(game().id)}
                              class="bg-deep/85 text-foam hover:text-sun absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-full transition md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
                            >
                              <span aria-hidden="true">×</span>
                            </button>
                          )}
                        </Show>
                      </>
                    )}
                  </Show>
                </li>
              )}
            </For>
          </ol>
        </section>
      </Show>

      <section aria-labelledby="profile-activity-title" class="shell mt-24">
        <h2 id="profile-activity-title" class={SECTION_TITLE}>
          {t('profile.activityTitle')}
        </h2>
        <Show
          when={props.profile.activity.length > 0}
          fallback={<p class="text-mist mt-8">{t('profile.activityEmpty')}</p>}
        >
          <ul class="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4 md:gap-x-8">
            <For each={props.profile.activity}>
              {(entry) => (
                <li>
                  <A href={`/games/${entry.game.slug}`} class={COVER_LINK}>
                    <GameCover game={entry.game} />
                  </A>
                  <h3 class="font-display mt-4 text-lg leading-tight font-semibold">
                    {entry.game.title}
                  </h3>
                  <Show when={entry.score}>
                    {(score) => (
                      <p class="mt-2 tracking-[0.2em]">
                        <span class="sr-only">{t('profile.score', { score: score() })}</span>
                        <span aria-hidden="true" class="text-aqua">
                          {'★'.repeat(score())}
                        </span>
                        <span aria-hidden="true" class="text-edge">
                          {'★'.repeat(5 - score())}
                        </span>
                      </p>
                    )}
                  </Show>
                  <Show when={entry.review}>
                    <p class="text-mist/80 border-aqua/50 mt-3 line-clamp-4 border-l-2 pl-3 text-sm italic">
                      {entry.review}
                    </p>
                  </Show>
                  <p class="text-mist/50 mt-3 text-xs">
                    <Show when={entry.status}>
                      {(status) => <>{t(`tracking.status.${status()}`)} · </>}
                    </Show>
                    <time datetime={entry.date}>{formatDate(entry.date)}</time>
                  </p>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </section>

      <ProfileLibrary userId={props.profile.id} editable={editable()} />
    </>
  )
}
