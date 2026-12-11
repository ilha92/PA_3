import type { Game } from '../types/game'
import { apiUrl, sendWithSession } from './api'

// Les statuts possibles, dans l'ordre où on les affiche.
export const STATUSES = ['envie', 'en_cours', 'termine', 'abandonne'] as const

export type TrackingStatus = (typeof STATUSES)[number]

export type Tracking = {
  status: TrackingStatus | null
  review: string | null
}

export type LibraryEntry = {
  status: TrackingStatus
  review: string | null
  game: Game
}

const trackingUrl = (slug: string) => `${apiUrl}/games/${encodeURIComponent(slug)}/tracking`

// Récupère le statut et l'avis de l'utilisateur pour un jeu.
export async function getTracking(slug: string): Promise<Tracking> {
  const response = await fetch(trackingUrl(slug), {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })
  if (!response.ok) throw new Error('Impossible de charger le suivi du jeu')

  return (await response.json()) as Tracking
}

// Enregistre le statut et l'avis de l'utilisateur pour un jeu.
export async function saveTracking(
  slug: string,
  status: TrackingStatus,
  review: string,
): Promise<Tracking> {
  const response = await sendWithSession(trackingUrl(slug), 'PUT', { status, review })
  if (!response.ok) throw new Error('Impossible d’enregistrer le suivi du jeu')

  return (await response.json()) as Tracking
}

// Retire le jeu de la bibliothèque de l'utilisateur.
export async function deleteTracking(slug: string): Promise<void> {
  const response = await sendWithSession(trackingUrl(slug), 'DELETE')
  if (!response.ok) throw new Error('Impossible de retirer le jeu de la bibliothèque')
}

// Récupère les jeux suivis par un joueur, éventuellement filtrés par statut.
export async function getLibrary(userId: string, status?: TrackingStatus): Promise<LibraryEntry[]> {
  const url = `${apiUrl}/users/${encodeURIComponent(userId)}/library`
  const response = await fetch(status ? `${url}?status=${status}` : url, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error('Impossible de charger la bibliothèque')

  const result = (await response.json()) as { data: LibraryEntry[] }
  return result.data
}

export type Review = {
  id: number
  author: string
  status: TrackingStatus
  review: string
  date: string
  likes: number
  // Vrai si l'utilisateur connecté a déjà aimé cet avis.
  likedByMe: boolean
}

// Récupère les avis écrits par tous les joueurs sur un jeu.
export async function getReviews(slug: string): Promise<Review[]> {
  const response = await fetch(`${apiUrl}/games/${encodeURIComponent(slug)}/reviews`, {
    headers: { Accept: 'application/json' },
    // On envoie la session pour savoir quels avis l'utilisateur a déjà aimés.
    credentials: 'include',
  })
  if (!response.ok) throw new Error('Impossible de charger les avis')

  const result = (await response.json()) as { data: Review[] }
  return result.data
}

// Ajoute un « J'aime » sur un avis.
export async function likeReview(reviewId: number): Promise<void> {
  const response = await sendWithSession(`${apiUrl}/reviews/${reviewId}/like`, 'POST')
  if (!response.ok) throw new Error('Impossible d’aimer cet avis')
}

// Retire le « J'aime » d'un avis.
export async function unlikeReview(reviewId: number): Promise<void> {
  const response = await sendWithSession(`${apiUrl}/reviews/${reviewId}/like`, 'DELETE')
  if (!response.ok) throw new Error('Impossible de retirer le « J’aime »')
}
