import { calculateProportions } from './calculateProportions.js'

/**
 * Convertit les proportions en arcs angulaires pour le rendu SVG.
 * Angles en degrés, sens horaire, départ à -90° (pointeur en haut).
 *
 * @param {Array} elements
 * @param {{ forceProportional?: boolean, startOffset?: number }} [options]
 * @returns {Array<{
 *   id: string,
 *   proportion: number,
 *   startAngle: number,
 *   endAngle: number,
 *   midAngle: number,
 *   sweepAngle: number,
 *   color: string,
 *   name: string,
 *   active: boolean
 * }>}
 */
export function calculateAngles(elements = [], options = {}) {
  const startOffset = options.startOffset ?? -90
  const proportions = calculateProportions(elements, {
    forceProportional: options.forceProportional,
  })
  const byId = new Map((elements || []).map((element) => [element.id, element]))

  let cursor = startOffset

  return proportions.map((item) => {
    const element = byId.get(item.id)
    const sweepAngle = (item.proportion / 100) * 360
    const startAngle = cursor
    const endAngle = cursor + sweepAngle
    const midAngle = startAngle + sweepAngle / 2
    cursor = endAngle

    return {
      id: item.id,
      proportion: item.proportion,
      startAngle,
      endAngle,
      midAngle,
      sweepAngle,
      color: element?.color || '#888888',
      name: element?.name || '',
      active: item.active,
    }
  })
}

/**
 * Angle cible (degrés) pour aligner le milieu du segment gagnant sous le pointeur (haut).
 * Utile pour l’animation de rotation.
 */
export function getTargetRotation(segment, spins = 5) {
  if (!segment) return spins * 360
  // Le pointeur est en haut (-90° dans le repère SVG). On aligne midAngle sur le haut.
  const fromTop = (((segment.midAngle + 90) % 360) + 360) % 360
  const align = (360 - fromTop) % 360
  return spins * 360 + align
}

/**
 * Construit un path SVG d’arc pour un segment de roue.
 */
export function describeArc(cx, cy, radius, startAngle, endAngle) {
  if (endAngle - startAngle >= 359.999) {
    // Cercle plein : deux demi-arcs
    const mid = startAngle + 180
    const first = polarToCartesian(cx, cy, radius, mid)
    const second = polarToCartesian(cx, cy, radius, endAngle)
    const origin = polarToCartesian(cx, cy, radius, startAngle)
    return [
      `M ${cx} ${cy}`,
      `L ${origin.x} ${origin.y}`,
      `A ${radius} ${radius} 0 1 1 ${first.x} ${first.y}`,
      `A ${radius} ${radius} 0 1 1 ${second.x} ${second.y}`,
      'Z',
    ].join(' ')
  }

  const start = polarToCartesian(cx, cy, radius, endAngle)
  const end = polarToCartesian(cx, cy, radius, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    'Z',
  ].join(' ')
}

export function polarToCartesian(cx, cy, radius, angleInDegrees) {
  const angleInRadians = (angleInDegrees * Math.PI) / 180
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  }
}
