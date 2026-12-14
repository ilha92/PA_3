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
  id: string
  name: string
  bio: string | null
  bannerUrl: string | null
  avatarUrl: string | null
  memberSince: string
  stats: {
    games: number
    finished: number
    ratings: number
    reviews: number
    followers: number
    following: number
  }
  /** Vrai si l'utilisateur connecté suit ce profil. */
  isFollowing: boolean
  favorites: Game[]
  activity: ActivityEntry[]
}

function resolveProfileImages(profile: Profile): Profile {
  return {
    ...profile,
    bannerUrl: profile.bannerUrl && `${apiOrigin}${profile.bannerUrl}`,
    avatarUrl: profile.avatarUrl && `${apiOrigin}${profile.avatarUrl}`,
  }
}

async function readProfile(response: Response): Promise<Profile> {
  if (!response.ok) throw new Error('Impossible de charger le profil')

  return resolveProfileImages((await response.json()) as Profile)
}

async function readPublicProfile(response: Response): Promise<Profile> {
  if (!response.ok) throw new Error('Impossible de charger le profil public')

  const { data } = (await response.json()) as { data: Profile }
  return resolveProfileImages(data)
}

export async function getPublicProfile(id: string): Promise<Profile | null> {
  const response = await fetch(`${apiUrl}/users/${encodeURIComponent(id)}`, {
    headers: { Accept: 'application/json' },
    // La session indique si l'utilisateur connecté suit déjà ce profil.
    credentials: 'include',
  })
  if (response.status === 404) return null
  return readPublicProfile(response)
}

export async function followUser(id: string, follow: boolean): Promise<Profile> {
  const url = `${apiUrl}/users/${encodeURIComponent(id)}/follow`
  return readPublicProfile(await sendWithSession(url, follow ? 'POST' : 'DELETE'))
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

export async function saveAmbiance(ambiance: string): Promise<void> {
  const response = await sendWithSession(`${apiUrl}/profile/ambiance`, 'PUT', { ambiance })
  if (!response.ok) throw new Error('Impossible de sauver le thème')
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
