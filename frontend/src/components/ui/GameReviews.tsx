import { createSignal, For, Show, type Resource } from 'solid-js'
import { useAuth } from '../../auth'
import { useI18n } from '../../i18n'
import { likeReview, unlikeReview, type Review } from '../../services/tracking'

type GameReviewsProps = {
  reviews: Resource<Review[]>
  // Appelée après un « J'aime », pour recharger les avis avec le bon nombre.
  onLikeChange?: () => void
}

export function GameReviews(props: GameReviewsProps) {
  const { locale, t } = useI18n()
  const { user } = useAuth()
  const [pendingId, setPendingId] = createSignal<number | null>(null)
  const [error, setError] = createSignal('')

  // Affiche la date au format du pays choisi, par exemple 1 déc. 2026.
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })

  // Le texte affiché au survol du bouton, selon la situation.
  const likeTitle = (review: Review) => {
    if (!user()) return t('reviews.signInToLike')
    return t(review.likedByMe ? 'reviews.unlike' : 'reviews.like', { author: review.author })
  }

  // Aime l'avis, ou retire le « J'aime » s'il était déjà aimé.
  async function toggleLike(review: Review) {
    setPendingId(review.id)
    setError('')
    try {
      if (review.likedByMe) {
        await unlikeReview(review.id)
      } else {
        await likeReview(review.id)
      }
      props.onLikeChange?.()
    } catch {
      setError(t('reviews.likeError'))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <section class="border-edge mt-12 border-t pt-8" aria-labelledby="game-reviews-title">
      <h2 id="game-reviews-title" class="font-display text-xl font-semibold">
        {t('reviews.title')}
      </h2>

      {/* On n'affiche le chargement que la première fois, pour éviter un clignotement après un like. */}
      <Show when={props.reviews.loading && !props.reviews()}>
        <p class="text-mist/60 mt-3 text-sm" role="status">
          {t('reviews.loading')}
        </p>
      </Show>
      <Show when={props.reviews.error}>
        <p class="text-sun mt-3 text-sm" role="alert">
          {t('reviews.error')}
        </p>
      </Show>
      <Show when={props.reviews()?.length === 0}>
        <p class="text-mist/70 mt-3 text-sm">{t('reviews.empty')}</p>
      </Show>
      <Show when={error()}>
        <p class="text-sun mt-3 text-sm" role="alert">
          {error()}
        </p>
      </Show>

      <ul class="mt-4 space-y-4">
        <For each={props.reviews()}>
          {(review) => (
            <li class="border-edge rounded-card border p-4">
              <div class="flex items-start justify-between gap-4">
                <p class="text-sm">
                  <span class="text-foam font-semibold">{review.author}</span>
                  <span class="text-aqua ml-2 text-xs">
                    {t(`tracking.status.${review.status}`)}
                  </span>
                  <span class="text-mist/60 ml-2 text-xs">{formatDate(review.date)}</span>
                </p>

                <button
                  type="button"
                  title={likeTitle(review)}
                  aria-label={likeTitle(review)}
                  aria-pressed={review.likedByMe}
                  disabled={!user() || pendingId() === review.id}
                  onClick={() => void toggleLike(review)}
                  class="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm transition disabled:cursor-not-allowed"
                  classList={{
                    'text-aqua': review.likedByMe,
                    'text-mist/60 hover:text-aqua': !review.likedByMe,
                  }}
                >
                  <span aria-hidden="true">{review.likedByMe ? '♥' : '♡'}</span>
                  <span>{review.likes}</span>
                </button>
              </div>
              <p class="text-mist mt-2 text-sm/relaxed whitespace-pre-line">{review.review}</p>
            </li>
          )}
        </For>
      </ul>
    </section>
  )
}
