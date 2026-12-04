/**
 * Forme des donnees de jeu retournee par l'API Laravel.
 */
export type Game = {
  id: string
  slug: string
  title: string
  releaseYear: number
  developer: string
  genres: string[]
  /** Jaquette verticale (ratio 3:4, format des jaquettes IGDB). */
  coverUrl: string
  /** Visuel large pour les futurs en-tetes de fiche. */
  backgroundUrl: string | null
  /** Note de reference sur 5, nulle si elle n'est pas renseignee. */
  rating: number | null
  /** Moyenne des notes des utilisateurs connectes, nulle sans avis. */
  communityRating: number | null
  communityRatingCount: number
  summary: string | null
}

/** Utilisee quand `coverUrl` est vide ou que l'image ne se charge pas. */
export const FALLBACK_COVER = '/covers/placeholder.svg'
