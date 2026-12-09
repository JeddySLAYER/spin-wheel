import { createId } from './ids.js'

export const STORAGE_KEY = 'dynamic-spin-wheel'
export const DATA_VERSION = 2

export const DISTRIBUTION_MODES = {
  FIXED: 'fixe',
  VARIABLE: 'variable',
}

export const BEHAVIORS = {
  CONSERVE: 'conservation',
  REDISTRIBUTE: 'redistribution',
}

export const DRAW_STATUS = {
  VALIDATED: 'validé',
  INVALIDATED: 'invalidé',
  PENDING: 'en_attente',
}

export const CHANGE_TYPES = {
  ADD_ELEMENT: 'ajout_element',
  REMOVE_ELEMENT: 'suppression_element',
  RENAME: 'modification_nom',
  QUANTITY: 'modification_quantite',
  FIXED_PROPORTION: 'modification_proportion_fixe',
  DISTRIBUTION_MODE: 'modification_mode_repartition',
  BEHAVIOR: 'modification_comportement',
  COLOR: 'modification_couleur',
  RESET: 'reinitialisation',
  SAVE_CONFIGURATION: 'sauvegarde_configuration',
  RESTORE_CONFIGURATION: 'restauration_configuration',
  DELETE_CONFIGURATION: 'suppression_configuration',
}

/** Origine d’une modification journalisée (filtre historique). */
export const CHANGE_SOURCES = {
  SETUP: 'setup',
  LIVE: 'live',
}

/** Palette de segments distincts (chaque portion a sa propre couleur). */
export const SEGMENT_COLORS = [
  '#E4572E',
  '#17BEBB',
  '#FFC914',
  '#2E86AB',
  '#A23B72',
  '#F18F01',
  '#3B1F2B',
  '#76B041',
  '#C73E1D',
  '#5C4B51',
]

export function createEmptyData() {
  return {
    version: DATA_VERSION,
    config: {
      distributionMode: 'mixed',
      createdAt: null,
      updatedAt: null,
      activeConfigurationId: null,
      activeConfigurationName: null,
    },
    elements: [],
    drawHistory: [],
    changeLog: [],
    savedConfigurations: [],
    /** Tirage en attente de décision (hors historique jusqu’à valider/invalider). */
    pendingDraw: null,
  }
}

export function createElement(partial = {}) {
  const initialQuantity = Number(partial.initialQuantity ?? partial.quantiteInitiale ?? 1)

  return {
    id: partial.id || createId('el'),
    name: partial.name || '',
    initialQuantity,
    remainingQuantity:
      partial.remainingQuantity !== undefined
        ? Number(partial.remainingQuantity)
        : initialQuantity,
    distributionMode: partial.distributionMode || DISTRIBUTION_MODES.VARIABLE,
    behavior: partial.behavior || BEHAVIORS.CONSERVE,
    fixedProportion: Number(partial.fixedProportion ?? 0),
    color: partial.color || SEGMENT_COLORS[0],
    active: partial.active !== undefined ? Boolean(partial.active) : true,
  }
}

export function nextSegmentColor(existingElements = []) {
  const used = new Set(existingElements.map((el) => el.color))
  const available = SEGMENT_COLORS.find((color) => !used.has(color))
  return available || SEGMENT_COLORS[existingElements.length % SEGMENT_COLORS.length]
}
