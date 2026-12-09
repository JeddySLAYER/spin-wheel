import { BEHAVIORS, DISTRIBUTION_MODES } from './defaults.js'
import { computeFixedShare } from './calculateProportions.js'

function isBlank(value) {
  return String(value ?? '').trim().length === 0
}

function isActive(element) {
  return Number(element.remainingQuantity) > 0
}

/**
 * Valide une configuration de roue.
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateConfiguration(elements = []) {
  const errors = []
  const warnings = []
  const list = Array.isArray(elements) ? elements : []

  if (list.length === 0) {
    errors.push('Ajoutez au moins un élément pour configurer la roue.')
    return { valid: false, errors, warnings }
  }

  const names = new Map()

  list.forEach((element, index) => {
    const label = element.name?.trim() || `Élément #${index + 1}`

    if (isBlank(element.name)) {
      errors.push(`${label} : le nom est obligatoire.`)
    } else {
      const key = element.name.trim().toLowerCase()
      if (names.has(key)) {
        errors.push(`Le nom « ${element.name.trim()} » est déjà utilisé. Choisissez un nom unique.`)
      }
      names.set(key, true)
    }

    const initial = Number(element.initialQuantity)
    const remaining = Number(element.remainingQuantity)

    if (!Number.isFinite(initial) || initial < 0) {
      errors.push(`${label} : la quantité initiale doit être un nombre ≥ 0.`)
    }

    if (!Number.isFinite(remaining) || remaining < 0) {
      errors.push(`${label} : la quantité restante doit être un nombre ≥ 0.`)
    }

    if (Number.isFinite(initial) && Number.isFinite(remaining) && remaining > initial) {
      warnings.push(
        `${label} : la quantité restante (${remaining}) dépasse la quantité initiale (${initial}).`,
      )
    }

    if (
      element.distributionMode !== DISTRIBUTION_MODES.FIXED &&
      element.distributionMode !== DISTRIBUTION_MODES.VARIABLE
    ) {
      errors.push(`${label} : mode de répartition invalide (fixe ou variable).`)
    }

    if (
      element.behavior !== BEHAVIORS.CONSERVE &&
      element.behavior !== BEHAVIORS.REDISTRIBUTE
    ) {
      errors.push(`${label} : comportement invalide (conservation ou redistribution).`)
    }

    if (element.distributionMode === DISTRIBUTION_MODES.FIXED) {
      const fixed = Number(element.fixedProportion)
      if (!Number.isFinite(fixed) || fixed <= 0 || fixed > 100) {
        errors.push(`${label} : la proportion fixe doit être comprise entre 0 (exclus) et 100.`)
      }

      if (element.behavior === BEHAVIORS.REDISTRIBUTE && initial <= 0) {
        errors.push(
          `${label} : une quantité initiale > 0 est requise pour le mode redistribution.`,
        )
      }
    }

    if (isBlank(element.color)) {
      warnings.push(`${label} : aucune couleur définie.`)
    }
  })

  const activeFixed = list.filter(
    (element) => isActive(element) && element.distributionMode === DISTRIBUTION_MODES.FIXED,
  )

  const configuredFixedSum = activeFixed.reduce(
    (sum, element) => sum + (Number(element.fixedProportion) || 0),
    0,
  )

  if (configuredFixedSum > 100 + 1e-9) {
    errors.push(
      `La somme des proportions fixes actives (${configuredFixedSum.toFixed(2)} %) dépasse 100 %.`,
    )
  }

  const effectiveFixedSum = activeFixed.reduce(
    (sum, element) => sum + computeFixedShare(element),
    0,
  )

  if (effectiveFixedSum > 100 + 1e-9) {
    warnings.push(
      `Les portions fixes effectives (${effectiveFixedSum.toFixed(2)} %) dépassent 100 % et seront normalisées.`,
    )
  }

  const activeVariables = list.filter(
    (element) =>
      isActive(element) && element.distributionMode === DISTRIBUTION_MODES.VARIABLE,
  )

  if (effectiveFixedSum >= 100 - 1e-9 && activeVariables.length > 0) {
    warnings.push(
      'Les éléments fixes occupent 100 % : les éléments variables n’auront aucune portion.',
    )
  }

  if (
    activeFixed.length > 0 &&
    activeVariables.length === 0 &&
    effectiveFixedSum > 0 &&
    effectiveFixedSum < 100 - 1e-9
  ) {
    warnings.push(
      'Aucun élément variable actif : les portions fixes seront renormalisées à 100 %.',
    )
  }

  const hasDrawable = list.some((element) => isActive(element))
  if (!hasDrawable) {
    errors.push('Aucun élément disponible pour un tirage (toutes les quantités sont à 0).')
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}

/**
 * Indique si un tirage est autorisé (au moins un élément avec quantité > 0).
 */
export function canSpin(elements = []) {
  return (Array.isArray(elements) ? elements : []).some(
    (element) => Number(element.remainingQuantity) > 0,
  )
}
