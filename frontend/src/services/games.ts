import {
  createGameComparator,
  type SortCriterion,
  type SortOrder,
} from '../algorithms/compareGames'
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

// Un jeu tel que le renvoie /api/games/all : seulement les champs d'une carte de jeu.
type CatalogEntry = Omit<Game, 'genres' | 'backgroundUrl' | 'summary'>

// Gardé en mémoire : tout le catalogue n'est téléchargé qu'une seule fois.
let allGamesRequest: Promise<Game[]> | undefined

// Récupère tout le catalogue d'un coup, pour le trier dans le navigateur.
export function getAllGames(): Promise<Game[]> {
  if (!allGamesRequest) {
    allGamesRequest = getApiData<{ data: CatalogEntry[] }>('/games/all').then((result) =>
      // Les champs non envoyés sont remplis à vide pour avoir un vrai objet Game.
      result.data.map((entry) => ({ ...entry, genres: [], backgroundUrl: null, summary: null })),
    )
    // En cas d'erreur, on oublie la requête pour pouvoir réessayer.
    allGamesRequest.catch(() => {
      allGamesRequest = undefined
    })
  }

  return allGamesRequest
}

// Oublie le catalogue gardé en mémoire (utilisé par les tests, pour repartir de zéro).
export function clearAllGamesCache(): void {
  allGamesRequest = undefined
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

// Lance l'algorithme choisi avec la fonction de comparaison donnée.
function runSort<T>(list: T[], algorithm: SortAlgorithm, compare: (a: T, b: T) => number): T[] {
  switch (algorithm) {
    case 'quick':
      return quickSort(list, compare)
    case 'merge':
      return mergeSort(list, compare)
    default:
      return insertionSort(list, compare)
  }
}

// Trie les jeux avec un algorithme du cours, par titre, note des joueurs ou année.
export function sortGames(
  gameList: Game[],
  algorithm: SortAlgorithm,
  locale: string,
  criterion: SortCriterion = 'title',
  order: SortOrder = 'asc',
): Game[] {
  return runSort(gameList, algorithm, createGameComparator(criterion, order, locale))
}

// Durée minimale de la mesure, en ms : le navigateur arrondit performance.now(), un seul tri serait trop court.
const MEASURE_TIME = 10

export type TimedSort = {
  games: Game[]
  // Temps moyen d'un tri, en ms.
  duration: number
  // Nombre de fois où l'algorithme a comparé deux jeux.
  comparisons: number
}

// Trie les jeux et renvoie aussi le temps moyen d'un tri et le nombre de comparaisons.
export function sortGamesWithTiming(
  gameList: Game[],
  algorithm: SortAlgorithm,
  locale: string,
  criterion: SortCriterion = 'title',
  order: SortOrder = 'asc',
): TimedSort {
  const compare = createGameComparator(criterion, order, locale)

  // Premier tri : il donne le résultat et compte les comparaisons.
  let comparisons = 0
  const countingCompare = (first: Game, second: Game) => {
    comparisons += 1
    return compare(first, second)
  }
  const firstStart = performance.now()
  const games = runSort(gameList, algorithm, countingCompare)
  const firstDuration = performance.now() - firstStart
  if (gameList.length < 2) return { games, duration: 0, comparisons }

  // Un tri long (au moins 10 ms) est déjà bien mesuré : on ne le refait pas, la page resterait figée deux fois.
  if (firstDuration >= MEASURE_TIME) return { games, duration: firstDuration, comparisons }

  // Tri court : on le répète pendant au moins 10 ms, puis on divise par le nombre de tris.
  let runs = 0
  const start = performance.now()
  do {
    runSort(gameList, algorithm, compare)
    runs += 1
  } while (performance.now() - start < MEASURE_TIME)

  return { games, duration: (performance.now() - start) / runs, comparisons }
}
