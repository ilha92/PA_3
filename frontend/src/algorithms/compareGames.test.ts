// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Game } from '../types/game'
import { createGameComparator } from './compareGames'
import { insertionSort, mergeSort, quickSort } from './sorting'

// Un faux jeu : seuls le titre, l'année et la note des joueurs comptent pour le tri.
const game = (title: string, releaseYear: number, communityRating: number | null) =>
  ({ title, releaseYear, communityRating }) as Game

const games = [
  game('Zelda', 2017, 4.5),
  game('Hades', 2020, null),
  game('animal Crossing', 2020, 3),
  game('Celeste', 2018, 4.5),
  game('Doom', 1993, null),
]

const titles = (list: Game[]) => list.map((current) => current.title)

describe.each([
  ['insertionSort', insertionSort],
  ['quickSort', quickSort],
  ['mergeSort', mergeSort],
])('%s', (_name, sort) => {
  it('trie par titre de A à Z, sans tenir compte des majuscules', () => {
    const sorted = sort(games, createGameComparator('title', 'asc', 'fr'))

    expect(titles(sorted)).toEqual(['animal Crossing', 'Celeste', 'Doom', 'Hades', 'Zelda'])
  })

  it('trie par titre de Z à A', () => {
    const sorted = sort(games, createGameComparator('title', 'desc', 'fr'))

    expect(titles(sorted)).toEqual(['Zelda', 'Hades', 'Doom', 'Celeste', 'animal Crossing'])
  })

  it('met la meilleure note d’abord, départage par le titre et laisse les jeux sans note à la fin', () => {
    const sorted = sort(games, createGameComparator('rating', 'desc', 'fr'))

    // Celeste et Zelda ont 4,5 : le titre les départage. Doom et Hades n'ont pas de note.
    expect(titles(sorted)).toEqual(['Celeste', 'Zelda', 'animal Crossing', 'Doom', 'Hades'])
  })

  it('laisse aussi les jeux sans note à la fin en ordre croissant', () => {
    const sorted = sort(games, createGameComparator('rating', 'asc', 'fr'))

    expect(titles(sorted)).toEqual(['animal Crossing', 'Celeste', 'Zelda', 'Doom', 'Hades'])
  })

  it('met le jeu le plus récent d’abord et départage par le titre', () => {
    const sorted = sort(games, createGameComparator('year', 'desc', 'fr'))

    // animal Crossing et Hades sont tous les deux de 2020.
    expect(titles(sorted)).toEqual(['animal Crossing', 'Hades', 'Celeste', 'Zelda', 'Doom'])
  })

  it('met le jeu le plus ancien d’abord en ordre croissant', () => {
    const sorted = sort(games, createGameComparator('year', 'asc', 'fr'))

    expect(titles(sorted)).toEqual(['Doom', 'Zelda', 'Celeste', 'animal Crossing', 'Hades'])
  })
})
