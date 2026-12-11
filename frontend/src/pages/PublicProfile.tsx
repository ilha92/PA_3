import { useNavigate, useParams } from '@solidjs/router'
import { createEffect, createResource, createSignal, Show } from 'solid-js'
import { useAuth } from '../auth'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { ProfileHeader } from '../components/profile/ProfileHeader'
import { ProfileSections } from '../components/profile/ProfileSections'
import { useI18n } from '../i18n'
import { followUser, getPublicProfile, type Profile } from '../services/profile'

export function PublicProfilePage() {
  const params = useParams()
  const { t } = useI18n()
  const { user } = useAuth()
  const navigate = useNavigate()

  createEffect(() => {
    if (String(user()?.id) === params.id) navigate('/profile', { replace: true })
  })
  const [profile, { refetch, mutate }] = createResource(() => params.id, getPublicProfile)
  const current = () => (profile.loading || profile.error ? undefined : profile())
  const [busy, setBusy] = createSignal(false)
  const [followError, setFollowError] = createSignal(false)

  async function toggleFollow(data: Profile) {
    if (!user()) return navigate('/login')
    setBusy(true)
    setFollowError(false)
    try {
      mutate(await followUser(data.id, !data.isFollowing))
    } catch {
      setFollowError(true)
    } finally {
      setBusy(false)
    }
  }

  createEffect(() => {
    const data = current()
    document.title = data
      ? t('publicProfile.namedTitle', { name: data.name })
      : t('publicProfile.title')
  })

  return (
    <>
      <Navbar />
      <main id="main" class="pb-28">
        <Show when={profile.loading}>
          <p class="shell text-mist pt-32 text-sm" role="status">
            {t('publicProfile.loading')}
          </p>
        </Show>
        <Show when={!profile.loading && profile.error}>
          <div class="shell pt-32">
            <p class="text-sun text-sm" role="alert">
              {t('publicProfile.error')}
            </p>
            <button
              type="button"
              class="text-aqua mt-4 cursor-pointer underline"
              onClick={() => void refetch()}
            >
              {t('publicProfile.retry')}
            </button>
          </div>
        </Show>
        <Show when={current() === null}>
          <p class="shell text-mist pt-32" role="status">
            {t('publicProfile.notFound')}
          </p>
        </Show>
        <Show when={current()}>
          {(data) => (
            <>
              <ProfileHeader
                profile={data()}
                busy={busy()}
                onFollow={() => void toggleFollow(data())}
              />
              <Show when={followError()}>
                <p class="shell text-sun mt-8 text-sm" role="alert">
                  {t('profile.followError')}
                </p>
              </Show>
              <ProfileSections profile={data()} />
            </>
          )}
        </Show>
      </main>
      <Footer />
    </>
  )
}
