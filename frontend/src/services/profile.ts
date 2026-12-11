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

export type PublicProfile = Pick<Profile, 'name' | 'bio' | 'avatarUrl' | 'bannerUrl'> & {
  id: string
}

function resolveProfileImages<T extends Pick<Profile, 'bannerUrl' | 'avatarUrl'>>(profile: T): T {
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

export async function getPublicProfile(id: string): Promise<PublicProfile | null> {
  const response = await fetch(`${apiUrl}/users/${encodeURIComponent(id)}`, {
    headers: { Accept: 'application/json' },
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error('Impossible de charger le profil public')

  const { data } = (await response.json()) as { data: PublicProfile }
  return resolveProfileImages(data)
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
