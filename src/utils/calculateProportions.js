import { BEHAVIORS, DISTRIBUTION_MODES } from './defaults.js'

const PRECISION = 6

function round(value, digits = PRECISION) {
  const factor = 10 ** digits
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function isActiveElement(element) {
  return Boolean(element) && Number(element.remainingQuantity) > 0
}

function isFixed(element) {
  return element.distributionMode === DISTRIBUTION_MODES.FIXED
}

function isVariable(element) {
  return element.distributionMode === DISTRIBUTION_MODES.VARIABLE
}

/**
 * Calcule la portion effective d'un élément fixe (hors normalisation globale).
 * Conservation : conserve la proportion fixe tant que la quantité > 0.
 * Redistribution : proportionInitiale × (restante / initiale).
 */
export function computeFixedShare(element) {
  if (!isActiveElement(element) || !isFixed(element)) {
    return 0
  }

  const base = Number(element.fixedProportion) || 0
  if (base <= 0) {
    return 0
  }

  if (element.behavior === BEHAVIORS.REDISTRIBUTE) {
    const initial = Number(element.initialQuantity) || 0
    if (initial <= 0) {
      return 0
    }
    return base * (Number(element.remainingQuantity) / initial)
  }

  return base
}

/**
 * Calcule les proportions de tous les éléments (somme = 100 % si au moins un actif).
 * Mode mixte : fixes d'abord, variables se partagent le reste.
 * Mode purement proportionnel : tous traités comme variables (quantités).
 *
 * @param {Array} elements
 * @param {{ forceProportional?: boolean }} [options]
 * @returns {Array<{ id: string, proportion: number, active: boolean }>}
 */
export function calculateProportions(elements = [], options = {}) {
  const { forceProportional = false } = options
  const list = Array.isArray(elements) ? elements : []

  if (list.length === 0) {
    return []
  }

  const active = list.filter(isActiveElement)

  if (active.length === 0) {
    return list.map((element) => ({
      id: element.id,
      proportion: 0,
      active: false,
    }))
  }

  const useProportionalOnly =
    forceProportional || active.every((element) => isVariable(element))

  const rawShares = new Map()

  if (useProportionalOnly) {
    const totalQty = active.reduce(
      (sum, element) => sum + Number(element.remainingQuantity),
      0,
    )

    active.forEach((element) => {
      const share =
        totalQty > 0 ? (Number(element.remainingQuantity) / totalQty) * 100 : 0
      rawShares.set(element.id, share)
    })
  } else {
    let fixedTotal = 0

    active.forEach((element) => {
      if (!isFixed(element)) return
      const share = computeFixedShare(element)
      rawShares.set(element.id, share)
      fixedTotal += share
    })

    // Si les fixes dépassent 100 %, on les normalise entre eux et les variables = 0.
    if (fixedTotal > 100) {
      active.forEach((element) => {
        if (!isFixed(element)) {
          rawShares.set(element.id, 0)
          return
        }
        const share = rawShares.get(element.id) || 0
        rawShares.set(element.id, (share / fixedTotal) * 100)
      })
    } else {
      const remainingSpace = 100 - fixedTotal
      const variables = active.filter(isVariable)
      const variableQty = variables.reduce(
        (sum, element) => sum + Number(element.remainingQuantity),
        0,
      )

      if (variables.length === 0 || variableQty <= 0 || remainingSpace <= 0) {
        // Pas de variables (ou espace nul) : renormaliser les fixes à 100 % si besoin.
        if (fixedTotal > 0 && fixedTotal < 100 && variables.length === 0) {
          active.forEach((element) => {
            if (!isFixed(element)) {
              rawShares.set(element.id, 0)
              return
            }
            const share = rawShares.get(element.id) || 0
            rawShares.set(element.id, (share / fixedTotal) * 100)
          })
        } else {
          variables.forEach((element) => rawShares.set(element.id, 0))
        }
      } else {
        variables.forEach((element) => {
          const share =
            (Number(element.remainingQuantity) / variableQty) * remainingSpace
          rawShares.set(element.id, share)
        })
      }
    }
  }

  // Arrondi + correction du résidu pour garantir une somme exacte à 100.
  const activeIds = active.map((element) => element.id)
  const rounded = new Map()
  let running = 0

  activeIds.forEach((id, index) => {
    const raw = rawShares.get(id) || 0
    if (index === activeIds.length - 1) {
      rounded.set(id, round(100 - running, 4))
    } else {
      const value = round(raw, 4)
      rounded.set(id, value)
      running += value
    }
  })

  return list.map((element) => {
    const activeFlag = isActiveElement(element)
    return {
      id: element.id,
      proportion: activeFlag ? rounded.get(element.id) || 0 : 0,
      active: activeFlag,
    }
  })
}

/**
 * Enrichit les éléments avec leur proportion calculée.
 */
export function withProportions(elements = [], options = {}) {
  const proportions = calculateProportions(elements, options)
  const byId = new Map(proportions.map((item) => [item.id, item]))

  return elements.map((element) => {
    const computed = byId.get(element.id)
    return {
      ...element,
      proportion: computed?.proportion ?? 0,
      active: computed?.active ?? false,
    }
  })
}

export function getProportionMap(elements = [], options = {}) {
  return Object.fromEntries(
    calculateProportions(elements, options).map((item) => [item.id, item.proportion]),
  )
}

export function sumProportions(proportions = []) {
  return round(
    proportions.reduce((sum, item) => sum + Number(item.proportion || 0), 0),
    4,
  )
}
