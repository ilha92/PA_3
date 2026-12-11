import { A, useNavigate } from '@solidjs/router'
import { createEffect, createResource, createSignal, Show } from 'solid-js'
import { useAuth } from '../auth'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { FavoritePicker } from '../components/profile/FavoritePicker'
import { ProfileEditor } from '../components/profile/ProfileEditor'
import { ProfileHeader } from '../components/profile/ProfileHeader'
import { ProfileSections } from '../components/profile/ProfileSections'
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

export function Profile() {
  const { t } = useI18n()
  const { user, ready, refresh } = useAuth()
  const navigate = useNavigate()
  const [profile, { mutate }] = createResource(() => Boolean(ready() && user()), getProfile)
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const [editing, setEditing] = createSignal(false)
  const [picking, setPicking] = createSignal(false)

  const current = () => (profile.error ? undefined : profile())
  const favoriteIds = () => current()?.favorites.map((game) => game.id) ?? []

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

                <ProfileSections
                  profile={data()}
                  busy={busy()}
                  onAddFavorite={() => setPicking(true)}
                  onRemoveFavorite={(id) =>
                    void updateFavorites(favoriteIds().filter((favorite) => favorite !== id))
                  }
                />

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
