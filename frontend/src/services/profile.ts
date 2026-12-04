import type { Game } from '../types/game'
import { apiOrigin, apiUrl, sendWithSession } from './api'
import type { TrackingStatus } from './tracking'

export type ActivityEntry = {
  game: Game
  score: number | null
  status: TrackingStatus | null
  review: string | null
  date: string
}

export type Profile = {
  name: string
  bio: string | null
  bannerUrl: string | null
  avatarUrl: string | null
  memberSince: string
  stats: { games: number; finished: number; ratings: number; reviews: number }
  favorites: Game[]
  activity: ActivityEntry[]
}

async function readProfile(response: Response): Promise<Profile> {
  if (!response.ok) throw new Error('Impossible de charger le profil')

  const profile = (await response.json()) as Profile
  // L'API renvoie des adresses relatives au serveur Laravel.
  return {
    ...profile,
    bannerUrl: profile.bannerUrl && `${apiOrigin}${profile.bannerUrl}`,
    avatarUrl: profile.avatarUrl && `${apiOrigin}${profile.avatarUrl}`,
  }
}

export type ProfileImage = 'banner' | 'avatar'

export async function getProfile(): Promise<Profile> {
  const response = await fetch(`${apiUrl}/profile`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })
  return readProfile(response)
}

export async function saveProfile(name: string, bio: string): Promise<Profile> {
  return readProfile(await sendWithSession(`${apiUrl}/profile`, 'PUT', { name, bio }))
}

/** `favorites` : les id des jeux, dans l'ordre d'affichage (4 maximum). */
export async function saveFavorites(favorites: string[]): Promise<Profile> {
  return readProfile(await sendWithSession(`${apiUrl}/profile/favorites`, 'PUT', { favorites }))
}

/** Renvoie faux si le mot de passe est incorrect. */
export async function deleteAccount(password: string): Promise<boolean> {
  const response = await sendWithSession(`${apiUrl}/profile`, 'DELETE', { password })
  if (response.status === 422) return false
  if (!response.ok) throw new Error('Impossible de supprimer le compte')
  return true
}

export async function uploadImage(type: ProfileImage, file: File): Promise<Profile> {
  const body = new FormData()
  body.append('image', file)
  return readProfile(await sendWithSession(`${apiUrl}/profile/${type}`, 'POST', body))
}

export async function deleteImage(type: ProfileImage): Promise<Profile> {
  return readProfile(await sendWithSession(`${apiUrl}/profile/${type}`, 'DELETE'))
}
