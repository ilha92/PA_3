import { A, useNavigate } from '@solidjs/router'
import { createEffect, createResource, createSignal, For, Show } from 'solid-js'
import { useAuth } from '../auth'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { FavoritePicker } from '../components/profile/FavoritePicker'
import { ProfileEditor } from '../components/profile/ProfileEditor'
import { ProfileHeader } from '../components/profile/ProfileHeader'
import { ProfileLibrary } from '../components/profile/ProfileLibrary'
import { GameCover } from '../components/ui/GameCover'
import { useI18n } from '../i18n'
import {
  deleteImage,
  getProfile,
  saveFavorites,
  uploadImage,
  type Profile as ProfileData,
  type ProfileImage,
} from '../services/profile'

const IMAGE_MAX_BYTES = 2_000_000
const SECTION_TITLE = 'eyebrow border-edge border-b pb-3'

export function Profile() {
  const { locale, t } = useI18n()
  const { user, ready, refresh } = useAuth()
  const navigate = useNavigate()
  const [profile, { mutate }] = createResource(() => Boolean(ready() && user()), getProfile)
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const [editing, setEditing] = createSignal(false)
  const [picking, setPicking] = createSignal(false)

  const current = () => (profile.error ? undefined : profile())
  const favoriteIds = () => current()?.favorites.map((game) => game.id) ?? []
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })

  createEffect(() => {
    document.title = t('profile.meta')
  })

  async function apply(request: Promise<ProfileData>, errorKey = 'profile.error') {
    setBusy(true)
    setError('')
    try {
      mutate(await request)
      return true
    } catch {
      setError(t(errorKey))
      return false
    } finally {
      setBusy(false)
    }
  }

  const updateFavorites = (ids: string[]) => apply(saveFavorites(ids))

  function upload(type: ProfileImage, file: File) {
    if (file.size > IMAGE_MAX_BYTES) return setError(t('profile.imageError'))
    void apply(uploadImage(type, file), 'profile.imageError')
  }

  return (
    <>
      <Navbar />
      <main id="main" class="pb-28">
        <Show
          when={ready() && user()}
          fallback={
            <p class="shell text-mist pt-32">
              {t('profile.signInPrompt')}{' '}
              <A href="/login" class="text-aqua underline">
                {t('rating.signIn')}
              </A>
            </p>
          }
        >
          <Show when={profile.loading && !current()}>
            <p class="shell text-mist/60 pt-32 text-sm" role="status">
              {t('profile.loading')}
            </p>
          </Show>
          <Show when={profile.error}>
            <p class="shell text-sun pt-32 text-sm" role="alert">
              {t('profile.loadError')}
            </p>
          </Show>

          <Show when={current()}>
            {(data) => (
              <>
                <ProfileHeader
                  profile={data()}
                  busy={busy()}
                  onUpload={upload}
                  onRemove={(type) => void apply(deleteImage(type))}
                  onEdit={() => setEditing(true)}
                />

                <Show when={error()}>
                  <p class="shell text-sun mt-8 text-sm" role="alert">
                    {error()}
                  </p>
                </Show>

                <section aria-labelledby="profile-favorites-title" class="shell mt-20">
                  <h2 id="profile-favorites-title" class={SECTION_TITLE}>
                    {t('profile.favoritesTitle')}
                  </h2>
                  <ol class="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
                    <For each={[0, 1, 2, 3]}>
                      {(slot) => (
                        <li class="group relative">
                          <span
                            aria-hidden="true"
                            class="font-display text-aqua bg-deep border-edge absolute -top-3 -left-3 z-10 rounded-md border px-2 py-1 text-xs font-bold"
                          >
                            {String(slot + 1).padStart(2, '0')}
                          </span>
                          <Show
                            when={data().favorites[slot]}
                            fallback={
                              <button
                                type="button"
                                disabled={busy()}
                                onClick={() => setPicking(true)}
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
                                <A
                                  href={`/games/${game().slug}`}
                                  class="rounded-card border-edge/60 shadow-cover hover:border-aqua/60 hover:shadow-glow block overflow-hidden border transition duration-500 hover:-translate-y-2"
                                >
                                  <GameCover game={game()} />
                                </A>
                                <button
                                  type="button"
                                  disabled={busy()}
                                  aria-label={t('profile.removeFavorite', { game: game().title })}
                                  onClick={() =>
                                    void updateFavorites(
                                      favoriteIds().filter((id) => id !== game().id),
                                    )
                                  }
                                  class="bg-deep/85 text-foam hover:text-sun absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-full transition md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
                                >
                                  <span aria-hidden="true">×</span>
                                </button>
                              </>
                            )}
                          </Show>
                        </li>
                      )}
                    </For>
                  </ol>
                </section>

                <section aria-labelledby="profile-activity-title" class="shell mt-24">
                  <h2 id="profile-activity-title" class={SECTION_TITLE}>
                    {t('profile.activityTitle')}
                  </h2>
                  <Show
                    when={data().activity.length > 0}
                    fallback={<p class="text-mist mt-8">{t('profile.activityEmpty')}</p>}
                  >
                    <ul class="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4 md:gap-x-8">
                      <For each={data().activity}>
                        {(entry) => (
                          <li>
                            <A
                              href={`/games/${entry.game.slug}`}
                              class="rounded-card border-edge/60 shadow-cover hover:border-aqua/60 hover:shadow-glow block overflow-hidden border transition duration-500 hover:-translate-y-2"
                            >
                              <GameCover game={entry.game} />
                            </A>
                            <h3 class="font-display mt-4 text-lg leading-tight font-semibold">
                              {entry.game.title}
                            </h3>
                            <Show when={entry.score}>
                              {(score) => (
                                <p class="mt-2 tracking-[0.2em]">
                                  <span class="sr-only">
                                    {t('profile.score', { score: score() })}
                                  </span>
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

                <ProfileLibrary />

                <FavoritePicker
                  open={picking()}
                  exclude={favoriteIds()}
                  onPick={(game) => void updateFavorites([...favoriteIds(), game.id])}
                  onClose={() => setPicking(false)}
                />

                <ProfileEditor
                  open={editing()}
                  profile={data()}
                  onSaved={(saved) => {
                    mutate(saved)
                    void refresh()
                  }}
                  onDeleted={() => void refresh().then(() => navigate('/'))}
                  onClose={() => setEditing(false)}
                />
              </>
            )}
          </Show>
        </Show>
      </main>
      <Footer />
    </>
  )
}
