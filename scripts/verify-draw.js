/**
 * Vérification du flux tirage / validation / invalidation.
 * Usage : npm run verify:draw
 */

import { createEmptyData, DISTRIBUTION_MODES, DRAW_STATUS, STORAGE_KEY } from '../src/utils/defaults.js'
import { loadData, saveData } from '../src/services/storageService.js'
import {
  addElement,
  invalidateDraw,
  performDraw,
  updateElement,
  validateDraw,
} from '../src/services/wheelService.js'

let passed = 0
let failed = 0

function assert(condition, message) {
  if (condition) {
    passed += 1
    console.log(`  ✓ ${message}`)
  } else {
    failed += 1
    console.error(`  ✗ ${message}`)
  }
}

const memoryStore = new Map()
globalThis.localStorage = {
  getItem(key) {
    return memoryStore.has(key) ? memoryStore.get(key) : null
  },
  setItem(key, value) {
    memoryStore.set(key, String(value))
  },
  removeItem(key) {
    memoryStore.delete(key)
  },
  clear() {
    memoryStore.clear()
  },
}

console.log('\n=== Vérifications tirage fata ===\n')

let data = createEmptyData()
data = addElement(data, {
  name: 'Cadeau Or',
  initialQuantity: 2,
  remainingQuantity: 2,
  distributionMode: DISTRIBUTION_MODES.VARIABLE,
  color: '#E4572E',
}).data
data = addElement(data, {
  name: 'Cadeau Argent',
  initialQuantity: 2,
  remainingQuantity: 2,
  distributionMode: DISTRIBUTION_MODES.VARIABLE,
  color: '#17BEBB',
}).data

console.log('Pas d’historique avant décision')
{
  const drawResult = performDraw(data, { random: () => 0.1 })
  assert(drawResult.ok, 'tirage OK')
  assert(drawResult.draw?.elementName === 'Cadeau Or', 'prix tiré = Cadeau Or')
  assert(data.drawHistory.length === 0, 'historique encore vide avant décision')
  assert(drawResult.draw.status === DRAW_STATUS.PENDING, 'pending hors historique')

  const invalidated = invalidateDraw(data, drawResult.draw)
  assert(invalidated.ok, 'invalidation OK')
  assert(invalidated.data.drawHistory.length === 1, '1 entrée historique')
  assert(invalidated.data.drawHistory[0].status === DRAW_STATUS.INVALIDATED, 'statut invalidé')
  assert(invalidated.data.drawHistory[0].prizeName === 'Cadeau Or', 'prix visible si invalidé')
  assert(invalidated.data.elements[0].remainingQuantity === 2, 'quantité inchangée')
  data = invalidated.data
}

console.log('\nValidation enregistre le prix')
{
  const drawResult = performDraw(data, { random: () => 0.1 })
  const validated = validateDraw(data, drawResult.draw)
  assert(validated.ok, 'validation OK')
  assert(validated.data.elements[0].remainingQuantity === 1, 'quantité à 1')
  assert(validated.data.drawHistory[0].status === DRAW_STATUS.VALIDATED, 'statut validé')
  assert(validated.data.drawHistory[0].prizeName === 'Cadeau Or', 'prix visible si validé')
  assert(validated.data.drawHistory.length === 2, 'historique conserve invalidé + validé')
  assert(
    validated.data.drawHistory.every((entry) => entry.status !== DRAW_STATUS.PENDING),
    'aucun en_attente en historique',
  )
  data = validated.data
}

console.log('\nÉpuisement puis réintégration')
{
  const exhausted = updateElement(data, data.elements[0].id, { remainingQuantity: 0 })
  assert(exhausted.ok && exhausted.data.elements[0].active === false, 'épuisé')
  const restocked = updateElement(exhausted.data, data.elements[0].id, { remainingQuantity: 3 })
  assert(restocked.ok && restocked.data.elements[0].active === true, 'réintégré')
}

console.log('\nPersistance du tirage en cours')
{
  memoryStore.clear()
  const drawResult = performDraw(data, { random: () => 0.1 })
  assert(drawResult.ok, 'tirage à persister OK')

  saveData({ ...data, pendingDraw: drawResult.draw })
  const reloaded = loadData()

  assert(reloaded.pendingDraw?.id === drawResult.draw.id, 'pending restauré après save/load')
  assert(reloaded.pendingDraw?.elementName === 'Cadeau Or', 'prix pending restauré')
  assert(reloaded.drawHistory.every((entry) => entry.status !== DRAW_STATUS.PENDING), 'pending absent de l’historique')
  assert(memoryStore.has(STORAGE_KEY), 'clé LocalStorage écrite')

  saveData({ ...data, pendingDraw: null })
  const cleared = loadData()
  assert(cleared.pendingDraw === null, 'pending effacé après décision')
}

console.log('\nRM-13 — 3 invalidations puis 1 validation')
{
  let session = createEmptyData()
  session = addElement(session, {
    name: 'Lot A',
    initialQuantity: 5,
    remainingQuantity: 5,
    distributionMode: DISTRIBUTION_MODES.VARIABLE,
    color: '#E4572E',
  }).data
  session = addElement(session, {
    name: 'Lot B',
    initialQuantity: 5,
    remainingQuantity: 5,
    distributionMode: DISTRIBUTION_MODES.VARIABLE,
    color: '#17BEBB',
  }).data

  const qtyBefore = session.elements.map((el) => el.remainingQuantity)
  const randoms = [0.1, 0.8, 0.2, 0.9]

  for (let i = 0; i < 3; i += 1) {
    const drawResult = performDraw(session, { random: () => randoms[i] })
    assert(drawResult.ok, `invalidation ${i + 1} : tirage OK`)
    const invalidated = invalidateDraw(session, drawResult.draw)
    assert(invalidated.ok, `invalidation ${i + 1} : OK`)
    session = invalidated.data
  }

  assert(session.drawHistory.length === 3, '3 tirages invalidés en historique')
  assert(
    session.drawHistory.every((entry) => entry.status === DRAW_STATUS.INVALIDATED),
    'les 3 ont le statut invalidé',
  )
  assert(
    session.elements.every((el, index) => el.remainingQuantity === qtyBefore[index]),
    'quantités inchangées après 3 invalidations',
  )

  const finalDraw = performDraw(session, { random: () => randoms[3] })
  assert(finalDraw.ok, '4ᵉ tirage OK')
  const validated = validateDraw(session, finalDraw.draw)
  assert(validated.ok, '4ᵉ tirage validé')
  session = validated.data

  const winnerId = finalDraw.draw.elementId
  const winner = session.elements.find((el) => el.id === winnerId)
  assert(winner.remainingQuantity === 4, 'seul le validé décrémente (−1)')
  assert(
    session.elements
      .filter((el) => el.id !== winnerId)
      .every((el) => el.remainingQuantity === 5),
    'les autres quantités restent à 5',
  )
  assert(session.drawHistory.length === 4, '4 entrées conservées')
  assert(
    session.drawHistory.filter((entry) => entry.status === DRAW_STATUS.INVALIDATED).length === 3,
    '3 invalidés toujours visibles',
  )
  assert(
    session.drawHistory.filter((entry) => entry.status === DRAW_STATUS.VALIDATED).length === 1,
    '1 seul validé',
  )
}

console.log(`\nRésultat : ${passed} OK / ${failed} KO\n`)
process.exit(failed === 0 ? 0 : 1)
