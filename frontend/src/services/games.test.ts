// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Game } from '../types/game'
import { sortGames, sortGamesWithTiming } from './games'

// Un faux jeu : seul le titre compte pour le tri.
const game = (title: string) => ({ title }) as Game
const titles = (games: Game[]) => games.map((current) => current.title)

describe('sortGames', () => {
  it.each(['insertion', 'quick', 'merge'] as const)(
    'trie par titre sans tenir compte des majuscules et des accents (%s)',
    (algorithm) => {
      const games = [game('zelda'), game('Élden Ring'), game('animal Crossing'), game('Doom')]

      expect(titles(sortGames(games, algorithm, 'fr'))).toEqual([
        'animal Crossing',
        'Doom',
        'Élden Ring',
        'zelda',
      ])
    },
  )
})

describe('sortGamesWithTiming', () => {
  it('renvoie les jeux triés et un temps moyen positif', () => {
    const games = [game('c'), game('a'), game('b')]

    const result = sortGamesWithTiming(games, 'merge', 'fr')

    expect(titles(result.games)).toEqual(['a', 'b', 'c'])
    expect(result.duration).toBeGreaterThan(0)
  })

  it('ne mesure rien quand il n’y a pas assez de jeux à trier', () => {
    expect(sortGamesWithTiming([], 'quick', 'fr')).toEqual({ games: [], duration: 0 })
    expect(sortGamesWithTiming([game('a')], 'quick', 'fr').duration).toBe(0)
  })
})
