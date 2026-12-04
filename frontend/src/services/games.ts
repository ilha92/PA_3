import { insertionSort, mergeSort, quickSort, type SortAlgorithm } from '../algorithms/sorting'
import type { Game } from '../types/game'
import { apiUrl } from './api'

async function getApiData<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) throw new Error('Game API request failed')

  return response.json() as Promise<T>
}

export type GamePage = {
  games: Game[]
  currentPage: number
  lastPage: number
  total: number
}

async function getPaginatedGames(
  path: string,
  params: URLSearchParams,
  page: number,
  genres: string[],
  signal?: AbortSignal,
): Promise<GamePage> {
  params.set('page', String(page))
  genres.forEach((genre) => params.append('genres[]', genre))
  const result = await getApiData<{
    data: Game[]
    meta: { current_page: number; last_page: number; total: number }
  }>(`${path}?${params}`, signal)

  return {
    games: result.data,
    currentPage: result.meta.current_page,
    lastPage: result.meta.last_page,
    total: result.meta.total,
  }
}

export async function getGamePage(
  page = 1,
  genres: string[] = [],
  signal?: AbortSignal,
): Promise<GamePage> {
  return getPaginatedGames('/games', new URLSearchParams(), page, genres, signal)
}

export async function getGenres(): Promise<string[]> {
  const result = await getApiData<{ data: string[] }>('/genres')
  return result.data
}

/** Recherche par titre, filtree par genres et paginee cote serveur comme le catalogue. */
export async function searchGamesFromApi(
  query: string,
  page = 1,
  genres: string[] = [],
  signal?: AbortSignal,
): Promise<GamePage> {
  return getPaginatedGames('/games/search', new URLSearchParams({ q: query }), page, genres, signal)
}

export async function getGameBySlug(slug: string): Promise<Game | undefined> {
  const response = await fetch(`${apiUrl}/games/${encodeURIComponent(slug)}`, {
    headers: { Accept: 'application/json' },
  })
  if (response.status === 404) return undefined
  if (!response.ok) throw new Error('Game API request failed')

  const result = (await response.json()) as { data: Game }
  return result.data
}

export function sortGames(gameList: Game[], algorithm: SortAlgorithm, locale: string): Game[] {
  const compareByTitle = (firstGame: Game, secondGame: Game) =>
    firstGame.title.localeCompare(secondGame.title, locale, { sensitivity: 'base' })

  switch (algorithm) {
    case 'quick':
      return quickSort(gameList, compareByTitle)
    case 'merge':
      return mergeSort(gameList, compareByTitle)
    default:
      return insertionSort(gameList, compareByTitle)
  }
}
