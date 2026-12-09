import {
  BEHAVIORS,
  CHANGE_TYPES,
  DISTRIBUTION_MODES,
  DRAW_STATUS,
  createEmptyData,
  createElement,
  nextSegmentColor,
} from '../utils/defaults.js'
import { createChangeLogEntry } from '../utils/changeLog.js'
import { createDrawEntry } from '../utils/drawHistory.js'
import { validateConfiguration, canSpin } from '../utils/validateConfiguration.js'
import { withProportions } from '../utils/calculateProportions.js'
import { selectWinner } from '../utils/selectWinner.js'
import { calculateAngles, getTargetRotation } from '../utils/calculateAngles.js'

function appendLogs(data, entries) {
  return {
    ...data,
    changeLog: [...(entries || []), ...(data.changeLog || [])],
  }
}

function syncActiveFlag(element) {
  return {
    ...element,
    active: Number(element.remainingQuantity) > 0,
  }
}

/**
 * Ajoute un élément à la configuration.
 */
export function addElement(data, draft, options = {}) {
  const initialQuantity = Number(draft.initialQuantity ?? 1)
  const element = syncActiveFlag(
    createElement({
      ...draft,
      initialQuantity,
      // Création : pas de restante saisie — elle part égale à l’initiale.
      remainingQuantity: initialQuantity,
      color: draft.color || nextSegmentColor(data.elements),
    }),
  )

  const nextElements = [...data.elements, element]
  const validation = validateConfiguration(nextElements)
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, warnings: validation.warnings, data }
  }

  const entry = createChangeLogEntry({
    type: CHANGE_TYPES.ADD_ELEMENT,
    elementId: element.id,
    elementName: element.name,
    newValue: element,
    description: `Ajout de « ${element.name} »`,
    source: options.source,
  })

  return {
    ok: true,
    errors: [],
    warnings: validation.warnings,
    data: appendLogs(
      {
        ...data,
        elements: nextElements,
        config: {
          ...data.config,
          createdAt: data.config.createdAt || new Date().toISOString(),
        },
      },
      [entry],
    ),
    element,
  }
}

/**
 * Met à jour un élément et journalise les champs modifiés.
 */
export function updateElement(data, elementId, patch, options = {}) {
  const index = data.elements.findIndex((item) => item.id === elementId)
  if (index === -1) {
    return { ok: false, errors: ['Élément introuvable.'], warnings: [], data }
  }

  const previous = data.elements[index]
  const merged = syncActiveFlag(
    createElement({
      ...previous,
      ...patch,
      id: previous.id,
    }),
  )

  const nextElements = data.elements.map((item, i) => (i === index ? merged : item))
  const validation = validateConfiguration(nextElements)
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, warnings: validation.warnings, data }
  }

  const logs = []
  const tracked = [
    ['name', CHANGE_TYPES.RENAME, 'nom'],
    ['remainingQuantity', CHANGE_TYPES.QUANTITY, 'quantité restante'],
    ['initialQuantity', CHANGE_TYPES.QUANTITY, 'quantité initiale'],
    ['fixedProportion', CHANGE_TYPES.FIXED_PROPORTION, 'proportion fixe'],
    ['distributionMode', CHANGE_TYPES.DISTRIBUTION_MODE, 'mode de répartition'],
    ['behavior', CHANGE_TYPES.BEHAVIOR, 'comportement'],
    ['color', CHANGE_TYPES.COLOR, 'couleur'],
  ]

  tracked.forEach(([field, type, label]) => {
    if (previous[field] !== merged[field]) {
      logs.push(
        createChangeLogEntry({
          type,
          elementId: merged.id,
          elementName: merged.name,
          field,
          oldValue: previous[field],
          newValue: merged[field],
          description: `Modification ${label} de « ${merged.name} »`,
          source: options.source,
        }),
      )
    }
  })

  return {
    ok: true,
    errors: [],
    warnings: validation.warnings,
    data: appendLogs({ ...data, elements: nextElements }, logs),
    element: merged,
  }
}

/**
 * Supprime un élément.
 */
export function removeElement(data, elementId, options = {}) {
  const target = data.elements.find((item) => item.id === elementId)
  if (!target) {
    return { ok: false, errors: ['Élément introuvable.'], warnings: [], data }
  }

  const nextElements = data.elements.filter((item) => item.id !== elementId)
  const validation =
    nextElements.length === 0
      ? { valid: true, errors: [], warnings: [] }
      : validateConfiguration(nextElements)

  if (!validation.valid) {
    return { ok: false, errors: validation.errors, warnings: validation.warnings, data }
  }

  const entry = createChangeLogEntry({
    type: CHANGE_TYPES.REMOVE_ELEMENT,
    elementId: target.id,
    elementName: target.name,
    oldValue: target,
    description: `Suppression de « ${target.name} »`,
    source: options.source,
  })

  return {
    ok: true,
    errors: [],
    warnings: validation.warnings,
    data: appendLogs({ ...data, elements: nextElements }, [entry]),
  }
}

export function getElementsWithProportions(elements) {
  return withProportions(elements)
}

export function getEmptyElementDraft(existingElements = []) {
  return {
    name: '',
    initialQuantity: 1,
    remainingQuantity: 1,
    distributionMode: DISTRIBUTION_MODES.VARIABLE,
    behavior: BEHAVIORS.CONSERVE,
    fixedProportion: 10,
    color: nextSegmentColor(existingElements),
  }
}

/**
 * Réinitialise la configuration tout en conservant une trace dans le journal.
 * L’historique des tirages est également remis à zéro.
 */
export function resetConfiguration(data) {
  const entry = createChangeLogEntry({
    type: CHANGE_TYPES.RESET,
    description: 'Réinitialisation complète de la configuration fata',
    oldValue: {
      elements: data.elements?.length || 0,
      draws: data.drawHistory?.length || 0,
    },
    newValue: { elements: 0, draws: 0 },
  })

  const empty = createEmptyData()
  return {
    ok: true,
    errors: [],
    data: {
      ...empty,
      // Conserve les anciennes configs pour pouvoir les réutiliser.
      savedConfigurations: data.savedConfigurations || [],
      changeLog: [entry, ...(data.changeLog || [])],
      config: {
        ...empty.config,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    },
  }
}

function toHistoryEntry(draw, status) {
  return {
    id: draw.id,
    elementId: draw.elementId,
    elementName: draw.elementName,
    prizeName: draw.elementName,
    proportion: Number(draw.proportion) || 0,
    color: draw.color || null,
    status,
    number: draw.number,
    date: draw.date,
    time: draw.time,
    timestamp: draw.timestamp,
    remainingAfter: draw.remainingAfter ?? null,
  }
}

/**
 * Effectue un tirage pondéré sans modifier les quantités ni l’historique.
 * Le résultat reste hors historique jusqu’à validation ou invalidation obligatoire
 * (persisté séparément dans le LocalStorage).
 */
export function performDraw(data, options = {}) {
  if (!canSpin(data.elements)) {
    return {
      ok: false,
      errors: ['Aucun élément disponible pour un tirage.'],
      draw: null,
      angles: calculateAngles(data.elements),
    }
  }

  const selection = selectWinner(data.elements, options)
  if (!selection.winner) {
    return {
      ok: false,
      errors: ['Impossible de déterminer un gagnant.'],
      draw: null,
      angles: calculateAngles(data.elements),
    }
  }

  const angles = calculateAngles(data.elements)
  const winningSegment = angles.find((item) => item.id === selection.winner.id)
  const nextNumber = (data.drawHistory?.length || 0) + 1

  const baseEntry = createDrawEntry({
    elementId: selection.winner.id,
    elementName: selection.winner.name,
    proportion: selection.proportion,
    status: DRAW_STATUS.PENDING,
    number: nextNumber,
  })

  const draw = {
    ...baseEntry,
    color: selection.winner.color,
    randomValue: selection.randomValue,
    targetRotation: getTargetRotation(winningSegment, options.spins ?? 5),
    segment: winningSegment,
  }

  return {
    ok: true,
    errors: [],
    draw,
    angles,
  }
}

/**
 * Valide un tirage : enregistre le prix dans l’historique + décrémente la quantité.
 */
export function validateDraw(data, pendingDraw) {
  if (!pendingDraw?.elementId || !pendingDraw?.id) {
    return { ok: false, errors: ['Aucun tirage à valider.'], data }
  }

  const index = data.elements.findIndex((item) => item.id === pendingDraw.elementId)
  if (index === -1) {
    return { ok: false, errors: ['Élément tiré introuvable.'], data }
  }

  const target = data.elements[index]
  if (Number(target.remainingQuantity) <= 0) {
    return { ok: false, errors: ['Cet élément est déjà épuisé.'], data }
  }

  const updated = syncActiveFlag({
    ...target,
    remainingQuantity: Number(target.remainingQuantity) - 1,
  })

  const entry = toHistoryEntry(
    {
      ...pendingDraw,
      remainingAfter: updated.remainingQuantity,
    },
    DRAW_STATUS.VALIDATED,
  )

  return {
    ok: true,
    errors: [],
    data: {
      ...data,
      elements: data.elements.map((item, i) => (i === index ? updated : item)),
      drawHistory: [entry, ...(data.drawHistory || [])],
    },
    entry,
  }
}

/**
 * Invalide un tirage : le prix reste dans l’historique, quantités inchangées.
 */
export function invalidateDraw(data, pendingDraw) {
  if (!pendingDraw?.elementId || !pendingDraw?.id) {
    return { ok: false, errors: ['Aucun tirage à invalider.'], data }
  }

  const entry = toHistoryEntry(pendingDraw, DRAW_STATUS.INVALIDATED)

  return {
    ok: true,
    errors: [],
    data: {
      ...data,
      drawHistory: [entry, ...(data.drawHistory || [])],
    },
    entry,
  }
}
