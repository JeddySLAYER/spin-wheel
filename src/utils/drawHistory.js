import { createId } from './ids.js'
import { DRAW_STATUS } from './defaults.js'

/**
 * Crée une entrée d’historique de tirage (snapshot au moment du tirage).
 */
export function createDrawEntry({
  elementId,
  elementName,
  proportion,
  status = DRAW_STATUS.PENDING,
  number = 1,
} = {}) {
  const now = new Date()

  return {
    id: createId('draw'),
    elementId,
    elementName,
    proportion: Number(proportion) || 0,
    status,
    number,
    date: now.toISOString().slice(0, 10),
    time: now.toTimeString().slice(0, 8),
    timestamp: now.toISOString(),
  }
}
