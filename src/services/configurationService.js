import { CHANGE_TYPES, createElement } from '../utils/defaults.js'
import { createChangeLogEntry } from '../utils/changeLog.js'
import { createId } from '../utils/ids.js'
import { validateConfiguration } from '../utils/validateConfiguration.js'

function cloneElements(elements = []) {
  return (elements || []).map((element) =>
    createElement({
      ...element,
      id: element.id,
    }),
  )
}

function withInitialQuantities(elements = []) {
  return cloneElements(elements).map((element) => ({
    ...element,
    remainingQuantity: Number(element.initialQuantity) || 0,
    active: Number(element.initialQuantity) > 0,
  }))
}

/**
 * Sauvegarde la configuration actuelle pour pouvoir la réutiliser plus tard.
 */
export function saveCurrentConfiguration(data, name, options = {}) {
  const trimmed = String(name || '').trim()
  if (!trimmed) {
    return { ok: false, errors: ['Donnez un nom à cette configuration.'], data }
  }

  if (!data.elements?.length) {
    return { ok: false, errors: ['Impossible de sauvegarder une roue vide.'], data }
  }

  const validation = validateConfiguration(data.elements)
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, warnings: validation.warnings, data }
  }

  const now = new Date()
  const snapshot = {
    id: createId('cfg'),
    name: trimmed,
    note: String(options.note || '').trim(),
    savedAt: now.toISOString(),
    date: now.toISOString().slice(0, 10),
    time: now.toTimeString().slice(0, 8),
    elementCount: data.elements.length,
    totalRemaining: data.elements.reduce(
      (sum, element) => sum + (Number(element.remainingQuantity) || 0),
      0,
    ),
    elements: cloneElements(data.elements),
    config: {
      distributionMode: data.config?.distributionMode || 'mixed',
    },
  }

  const entry = createChangeLogEntry({
    type: CHANGE_TYPES.SAVE_CONFIGURATION,
    description: `Configuration sauvegardée « ${trimmed} »`,
    newValue: trimmed,
  })

  return {
    ok: true,
    errors: [],
    warnings: validation.warnings,
    configuration: snapshot,
    data: {
      ...data,
      savedConfigurations: [snapshot, ...(data.savedConfigurations || [])],
      changeLog: [entry, ...(data.changeLog || [])],
      config: {
        ...data.config,
        activeConfigurationId: snapshot.id,
        activeConfigurationName: snapshot.name,
      },
    },
  }
}

/**
 * Restaure une ancienne configuration pour relancer des tirages.
 * @param {'snapshot'|'initial'} mode
 *   - snapshot : quantités restantes telles que sauvegardées
 *   - initial : repart de zéro avec les quantités initiales
 */
export function restoreConfiguration(data, configurationId, mode = 'snapshot') {
  const target = (data.savedConfigurations || []).find((item) => item.id === configurationId)
  if (!target) {
    return { ok: false, errors: ['Configuration introuvable.'], data }
  }

  const restoredElements =
    mode === 'initial' ? withInitialQuantities(target.elements) : cloneElements(target.elements)

  const validation = validateConfiguration(restoredElements)
  if (!validation.valid) {
    return {
      ok: false,
      errors: [
        'Cette configuration ne peut plus être restaurée en l’état.',
        ...validation.errors,
      ],
      warnings: validation.warnings,
      data,
    }
  }

  const modeLabel =
    mode === 'initial' ? 'quantités initiales' : 'état sauvegardé (quantités restantes)'

  const entry = createChangeLogEntry({
    type: CHANGE_TYPES.RESTORE_CONFIGURATION,
    description: `Configuration restaurée « ${target.name} » (${modeLabel})`,
    oldValue: data.config?.activeConfigurationName || null,
    newValue: target.name,
  })

  return {
    ok: true,
    errors: [],
    warnings: validation.warnings,
    configuration: target,
    data: {
      ...data,
      elements: restoredElements,
      changeLog: [entry, ...(data.changeLog || [])],
      config: {
        ...data.config,
        distributionMode: target.config?.distributionMode || data.config?.distributionMode,
        activeConfigurationId: target.id,
        activeConfigurationName: target.name,
        updatedAt: new Date().toISOString(),
      },
    },
  }
}

export function deleteSavedConfiguration(data, configurationId) {
  const target = (data.savedConfigurations || []).find((item) => item.id === configurationId)
  if (!target) {
    return { ok: false, errors: ['Configuration introuvable.'], data }
  }

  const entry = createChangeLogEntry({
    type: CHANGE_TYPES.DELETE_CONFIGURATION,
    description: `Configuration supprimée « ${target.name} »`,
    oldValue: target.name,
  })

  const nextSaved = (data.savedConfigurations || []).filter((item) => item.id !== configurationId)
  const clearingActive = data.config?.activeConfigurationId === configurationId

  return {
    ok: true,
    errors: [],
    data: {
      ...data,
      savedConfigurations: nextSaved,
      changeLog: [entry, ...(data.changeLog || [])],
      config: clearingActive
        ? {
            ...data.config,
            activeConfigurationId: null,
            activeConfigurationName: null,
          }
        : data.config,
    },
  }
}
