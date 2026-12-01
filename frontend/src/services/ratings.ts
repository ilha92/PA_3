import { apiUrl, sendWithSession } from './api'

type RatingResponse = {
  rating: number | null
}

const ratingUrl = (slug: string) => `${apiUrl}/games/${encodeURIComponent(slug)}/rating`

export async function getGameRating(slug: string, signal?: AbortSignal): Promise<number | null> {
  const response = await fetch(ratingUrl(slug), {
    headers: { Accept: 'application/json' },
    credentials: 'include',
    signal,
  })

  if (!response.ok) throw new Error('Unable to load game rating')

  const result = (await response.json()) as RatingResponse
  return result.rating
}

export async function saveGameRating(slug: string, score: number): Promise<number> {
  const response = await sendWithSession(ratingUrl(slug), 'PUT', { score })
  if (!response.ok) throw new Error('Unable to save game rating')

  const result = (await response.json()) as RatingResponse
  if (result.rating === null) throw new Error('Saved game rating is missing')
  return result.rating
}

export async function deleteGameRating(slug: string): Promise<void> {
  const response = await sendWithSession(ratingUrl(slug), 'DELETE')
  if (!response.ok) throw new Error('Unable to remove game rating')
}
