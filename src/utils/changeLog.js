import { createId } from './ids.js'

/**
 * Crée une entrée du journal des modifications (distinct de l’historique des tirages).
 */
export function createChangeLogEntry({
  type,
  elementId = null,
  elementName = null,
  field = null,
  oldValue = null,
  newValue = null,
  description = '',
} = {}) {
  const now = new Date()

  return {
    id: createId('chg'),
    type,
    elementId,
    elementName,
    field,
    oldValue,
    newValue,
    date: now.toISOString().slice(0, 10),
    time: now.toTimeString().slice(0, 8),
    timestamp: now.toISOString(),
    description,
  }
}
