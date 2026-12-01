import { A } from '@solidjs/router'
import { createEffect, createSignal, For, Show } from 'solid-js'
import { useAuth } from '../../auth'
import { useI18n } from '../../i18n'
import {
  deleteTracking,
  getTracking,
  saveTracking,
  STATUSES,
  type TrackingStatus,
} from '../../services/tracking'

type GameTrackingProps = {
  slug: string
  // Appelée après un enregistrement ou une suppression, pour recharger les avis.
  onTrackingChange?: () => void
}

export function GameTracking(props: GameTrackingProps) {
  const { user, ready } = useAuth()
  const { t } = useI18n()
  const [status, setStatus] = createSignal<TrackingStatus | null>(null)
  const [review, setReview] = createSignal('')
  const [isTracked, setIsTracked] = createSignal(false)
  const [isLoading, setIsLoading] = createSignal(false)
  const [isSaving, setIsSaving] = createSignal(false)
  const [error, setError] = createSignal('')
  const [message, setMessage] = createSignal('')

  // Charge le suivi existant dès que l'utilisateur est connecté.
  createEffect(() => {
    if (!ready() || !user()) return

    setIsLoading(true)
    getTracking(props.slug)
      .then((tracking) => {
        setStatus(tracking.status)
        setReview(tracking.review ?? '')
        setIsTracked(tracking.status !== null)
      })
      .catch(() => setError(t('tracking.error')))
      .finally(() => setIsLoading(false))
  })

  async function save() {
    const currentStatus = status()
    if (currentStatus === null) return

    setIsSaving(true)
    setError('')
    setMessage('')
    try {
      await saveTracking(props.slug, currentStatus, review())
      setIsTracked(true)
      setMessage(t('tracking.saved'))
      props.onTrackingChange?.()
    } catch {
      setError(t('tracking.error'))
    } finally {
      setIsSaving(false)
    }
  }

  async function remove() {
    setIsSaving(true)
    setError('')
    setMessage('')
    try {
      await deleteTracking(props.slug)
      setStatus(null)
      setReview('')
      setIsTracked(false)
      setMessage(t('tracking.removed'))
      props.onTrackingChange?.()
    } catch {
      setError(t('tracking.error'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section class="border-edge mt-8 border-t pt-6" aria-labelledby="game-tracking-title">
      <h2 id="game-tracking-title" class="font-display text-xl font-semibold">
        {t('tracking.title')}
      </h2>

      <Show
        when={ready() && user()}
        fallback={
          <p class="text-mist/70 mt-3 text-sm">
            {t('tracking.signInPrompt')}{' '}
            <A href="/login" class="text-aqua underline">
              {t('rating.signIn')}
            </A>
          </p>
        }
      >
        <p class="text-mist/70 mt-3 text-sm">{t('tracking.statusLabel')}</p>
        <div class="mt-2 flex flex-wrap gap-2" role="group" aria-label={t('tracking.statusLabel')}>
          <For each={STATUSES}>
            {(choice) => (
              <button
                type="button"
                aria-pressed={status() === choice}
                disabled={isLoading() || isSaving()}
                onClick={() => setStatus(choice)}
                class="rounded-md border px-3 py-1.5 text-sm transition disabled:opacity-50"
                classList={{
                  'border-aqua bg-aqua text-deep font-semibold': status() === choice,
                  'border-edge text-mist hover:border-aqua': status() !== choice,
                }}
              >
                {t(`tracking.status.${choice}`)}
              </button>
            )}
          </For>
        </div>

        <label class="text-mist/70 mt-4 block text-sm">
          {t('tracking.reviewLabel')}
          <textarea
            rows="3"
            maxLength={2000}
            value={review()}
            onInput={(event) => setReview(event.currentTarget.value)}
            placeholder={t('tracking.reviewPlaceholder')}
            class="bg-deep border-edge focus:border-aqua text-foam mt-2 w-full rounded-md border px-3 py-2 transition outline-none"
          />
        </label>

        <div class="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={status() === null || isSaving() || isLoading()}
            onClick={() => void save()}
            class="bg-aqua text-deep rounded-md px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('tracking.save')}
          </button>
          <Show when={isTracked()}>
            <button
              type="button"
              disabled={isSaving() || isLoading()}
              onClick={() => void remove()}
              class="border-edge text-mist hover:border-aqua rounded-md border px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t('tracking.remove')}
            </button>
          </Show>
          <Show when={isLoading()}>
            <span class="text-mist/60 text-sm" role="status">
              {t('tracking.loading')}
            </span>
          </Show>
        </div>

        <Show when={error()}>
          <p class="text-sun mt-3 text-sm" role="alert">
            {error()}
          </p>
        </Show>
        <Show when={message()}>
          <p class="text-mist/70 mt-3 text-sm" role="status">
            {message()}
          </p>
        </Show>
      </Show>
    </section>
  )
}
