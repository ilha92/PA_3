// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { insertionSort, mergeSort, quickSort } from './sorting'

const byNumber = (a: number, b: number) => a - b

describe.each([
  ['insertionSort', insertionSort],
  ['quickSort', quickSort],
  ['mergeSort', mergeSort],
])('%s', (_name, sort) => {
  it('trie les nombres dans l’ordre croissant', () => {
    expect(sort([5, 3, 9, 1, 7], byNumber)).toEqual([1, 3, 5, 7, 9])
  })

  it('garde les doublons', () => {
    expect(sort([2, 1, 2, 1], byNumber)).toEqual([1, 1, 2, 2])
  })

  it('gere les tableaux vides ou a un element', () => {
    expect(sort([], byNumber)).toEqual([])
    expect(sort([4], byNumber)).toEqual([4])
  })

  it('ne modifie pas le tableau d’origine', () => {
    const input = [3, 1, 2]
    sort(input, byNumber)
    expect(input).toEqual([3, 1, 2])
  })

  it('utilise la fonction de comparaison fournie', () => {
    const titles = ['zelda', 'Hades', 'celeste']
    const byTitle = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' })
    expect(sort(titles, byTitle)).toEqual(['celeste', 'Hades', 'zelda'])
  })
})
