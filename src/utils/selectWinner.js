import { calculateProportions } from './calculateProportions.js'

/**
 * Tirage aléatoire pondéré selon les proportions calculées.
 * Le gagnant est déterminé ici ; l’animation ne fait que représenter le résultat.
 *
 * @param {Array} elements
 * @param {{ random?: () => number, forceProportional?: boolean }} [options]
 * @returns {{ winner: object|null, proportion: number, randomValue: number, segments: Array }}
 */
export function selectWinner(elements = [], options = {}) {
  const random = typeof options.random === 'function' ? options.random : Math.random
  const proportions = calculateProportions(elements, {
    forceProportional: options.forceProportional,
  })

  const byId = new Map((elements || []).map((element) => [element.id, element]))
  const segments = proportions
    .filter((item) => item.active && item.proportion > 0)
    .map((item) => ({
      id: item.id,
      proportion: item.proportion,
      element: byId.get(item.id) || null,
    }))

  if (segments.length === 0) {
    return {
      winner: null,
      proportion: 0,
      randomValue: 0,
      segments,
    }
  }

  const randomValue = random()
  // Clamp pour éviter le cas edge random() === 1
  const pointer = Math.min(Math.max(randomValue, 0), 0.999999999) * 100

  let cumulative = 0
  for (const segment of segments) {
    cumulative += segment.proportion
    if (pointer < cumulative) {
      return {
        winner: segment.element,
        proportion: segment.proportion,
        randomValue,
        segments,
      }
    }
  }

  const fallback = segments[segments.length - 1]
  return {
    winner: fallback.element,
    proportion: fallback.proportion,
    randomValue,
    segments,
  }
}

/**
 * Retourne l’index du segment gagnant dans la liste des angles/segments actifs.
 */
export function findWinnerSegmentIndex(segments, winnerId) {
  return segments.findIndex((segment) => segment.id === winnerId)
}
