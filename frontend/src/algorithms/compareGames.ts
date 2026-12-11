import type { Game } from '../types/game'

// Ce sur quoi on trie les jeux.
export type SortCriterion = 'title' | 'rating' | 'year'

// Croissant (du plus petit au plus grand) ou décroissant.
export type SortOrder = 'asc' | 'desc'

// Le sens le plus utile pour chaque critère : A → Z, meilleure note d'abord, plus récent d'abord.
export const DEFAULT_ORDER: Record<SortCriterion, SortOrder> = {
  title: 'asc',
  rating: 'desc',
  year: 'desc',
}

// Seuls ces champs servent à comparer deux jeux.
type ComparableGame = Pick<Game, 'title' | 'releaseYear' | 'communityRating'>

// Fabrique la fonction de comparaison donnée aux algorithmes de tri (insertion, quick, merge).
export function createGameComparator(
  criterion: SortCriterion,
  order: SortOrder,
  locale: string,
): (first: ComparableGame, second: ComparableGame) => number {
  // Créé une seule fois : comparer avec localeCompare et des options serait 100 fois plus lent.
  const collator = new Intl.Collator(locale, { sensitivity: 'base' })
  const byTitle = (first: ComparableGame, second: ComparableGame) =>
    collator.compare(first.title, second.title)

  // 1 garde le résultat, -1 l'inverse : c'est ce qui fait passer de croissant à décroissant.
  const direction = order === 'asc' ? 1 : -1

  // La valeur comparée : la note des joueurs ou l'année de sortie.
  const valueOf = (game: ComparableGame) =>
    criterion === 'rating' ? game.communityRating : game.releaseYear

  return (first, second) => {
    if (criterion === 'title') return direction * byTitle(first, second)

    const firstValue = valueOf(first)
    const secondValue = valueOf(second)

    // Les jeux sans valeur vont toujours à la fin, quel que soit le sens du tri.
    if (firstValue == null && secondValue == null) return byTitle(first, second)
    if (firstValue == null) return 1
    if (secondValue == null) return -1

    if (firstValue !== secondValue) return direction * (firstValue - secondValue)

    // Même valeur : le titre départage, toujours de A à Z.
    return byTitle(first, second)
  }
}
