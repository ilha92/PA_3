import { For, Show } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { useI18n } from '../../i18n'
import type { Profile, ProfileImage } from '../../services/profile'

type ProfileHeaderProps =
  | {
      profile: Profile
      busy: boolean
      onUpload: (type: ProfileImage, file: File) => void
      onRemove: (type: ProfileImage) => void
      onEdit: () => void
      onFollow?: never
    }
  | {
      profile: Profile
      busy?: boolean
      onFollow?: () => void
      onUpload?: never
      onRemove?: never
      onEdit?: never
    }

const STAT_KEYS = ['games', 'finished', 'ratings', 'reviews', 'followers', 'following'] as const

function ImageInput(props: { disabled: boolean; onFile: (file: File) => void }) {
  return (
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      class="sr-only"
      disabled={props.disabled}
      onChange={(event) => {
        const file = event.currentTarget.files?.[0]
        if (file) props.onFile(file)
        event.currentTarget.value = ''
      }}
    />
  )
}

export function ProfileHeader(props: ProfileHeaderProps) {
  const { locale, t } = useI18n()

  const buttonClass =
    'border-foam/30 bg-deep/60 text-foam hover:border-aqua hover:text-aqua cursor-pointer rounded-pill border px-4 py-2 text-[0.68rem] font-medium tracking-[0.18em] uppercase backdrop-blur-md transition-colors'

  return (
    <header>
      <div
        class="profile-banner relative h-[46vh] min-h-80"
        classList={{ 'hero-sky': !props.profile.bannerUrl }}
      >
        <Show when={props.profile.bannerUrl}>
          {(src) => (
            <img
              src={src()}
              alt=""
              fetchpriority="high"
              class="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </Show>
        <Show when={props.onUpload}>
          <div class="shell relative z-10 flex justify-end gap-3 pt-20">
            <label
              class={`${buttonClass} has-[:focus-visible]:outline-aqua has-[:focus-visible]:outline-2`}
            >
              {t('profile.changeBanner')}
              <ImageInput
                disabled={!!props.busy}
                onFile={(file) => props.onUpload?.('banner', file)}
              />
            </label>
            <Show when={props.profile.bannerUrl}>
              <button
                type="button"
                class={buttonClass}
                disabled={props.busy}
                onClick={() => props.onRemove?.('banner')}
              >
                {t('profile.removeBanner')}
              </button>
            </Show>
          </div>
        </Show>
      </div>

      <div class="shell relative z-10 -mt-32 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
        <div class="min-w-0">
          <div class="flex items-center gap-6">
            <div class="group relative shrink-0">
              <Dynamic
                component={props.onUpload ? 'label' : 'div'}
                class="shadow-glow has-[:focus-visible]:outline-aqua block rounded-full bg-(image:--chrome) p-[3px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4"
                classList={{ 'cursor-pointer': !!props.onUpload }}
              >
                <Show when={props.onUpload}>
                  <span class="sr-only">{t('profile.changeAvatar')}</span>
                </Show>
                <span class="bg-deep font-display relative grid size-24 place-items-center overflow-hidden rounded-full text-5xl font-extrabold md:size-32">
                  <Show
                    when={props.profile.avatarUrl}
                    fallback={
                      <span aria-hidden="true" class="chrome-text">
                        {props.profile.name.charAt(0).toUpperCase()}
                      </span>
                    }
                  >
                    {(src) => <img src={src()} alt="" class="h-full w-full object-cover" />}
                  </Show>
                  <Show when={props.onUpload}>
                    <span
                      aria-hidden="true"
                      class="bg-deep/70 text-foam absolute inset-0 grid place-items-center font-sans text-[0.6rem] font-medium tracking-[0.18em] uppercase opacity-0 transition-opacity group-hover:opacity-100 group-has-[:focus-visible]:opacity-100"
                    >
                      {t('profile.editAvatar')}
                    </span>
                  </Show>
                </span>
                <Show when={props.onUpload}>
                  <ImageInput
                    disabled={!!props.busy}
                    onFile={(file) => props.onUpload?.('avatar', file)}
                  />
                </Show>
              </Dynamic>
              <Show when={props.onRemove && props.profile.avatarUrl}>
                <button
                  type="button"
                  disabled={props.busy}
                  aria-label={t('profile.removeAvatar')}
                  onClick={() => props.onRemove?.('avatar')}
                  class="bg-deep border-edge text-foam hover:text-sun absolute right-0 bottom-0 grid size-8 cursor-pointer place-items-center rounded-full border transition-colors"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </Show>
            </div>
            <div class="min-w-0">
              <h1 class="wordmark text-display pr-4 break-words">{props.profile.name}</h1>
              <p class="text-mist mt-3 text-sm">
                {t('profile.memberSince', {
                  date: new Date(props.profile.memberSince).toLocaleDateString(locale(), {
                    month: 'long',
                    year: 'numeric',
                  }),
                })}
              </p>
              <Show when={props.onEdit}>
                <button
                  type="button"
                  onClick={() => props.onEdit?.()}
                  class="border-edge text-mist hover:border-aqua hover:text-aqua rounded-pill mt-4 inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-[0.68rem] font-medium tracking-[0.18em] uppercase transition-colors"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    class="size-3.5"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                  {t('profile.edit')}
                </button>
              </Show>
              <Show when={props.onFollow}>
                {(follow) => (
                  <button
                    type="button"
                    disabled={props.busy}
                    aria-pressed={props.profile.isFollowing}
                    onClick={() => follow()()}
                    class="rounded-pill mt-4 cursor-pointer border px-5 py-1.5 text-[0.68rem] font-semibold tracking-[0.18em] uppercase transition-colors"
                    classList={{
                      'border-aqua bg-aqua text-deep hover:bg-foam hover:border-foam':
                        !props.profile.isFollowing,
                      'border-edge text-mist hover:border-sun hover:text-sun':
                        props.profile.isFollowing,
                    }}
                  >
                    {t(props.profile.isFollowing ? 'profile.following' : 'profile.follow')}
                  </button>
                )}
              </Show>
            </div>
          </div>
          <Show when={props.profile.bio}>
            <p class="text-foam/90 mt-6 max-w-xl leading-relaxed whitespace-pre-line">
              {props.profile.bio}
            </p>
          </Show>
        </div>

        <dl class="flex flex-wrap gap-x-8 gap-y-6 md:gap-x-10">
          <For each={STAT_KEYS}>
            {(key) => (
              <div class="flex flex-col-reverse gap-2">
                <dt class="text-mist text-[0.68rem] tracking-[0.18em] uppercase">
                  {t(`profile.stats.${key}`)}
                </dt>
                <dd class="font-display text-numeral chrome-text font-bold">
                  {props.profile.stats[key]}
                </dd>
              </div>
            )}
          </For>
        </dl>
      </div>
    </header>
  )
}
