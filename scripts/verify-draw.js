/**
 * Vérification du flux tirage / validation / invalidation.
 * Usage : npm run verify:draw
 */

import { createEmptyData, DISTRIBUTION_MODES, DRAW_STATUS } from '../src/utils/defaults.js'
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
  assert(drawResult.draw.status === DRAW_STATUS.PENDING, 'pending seulement en mémoire')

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

console.log(`\nRésultat : ${passed} OK / ${failed} KO\n`)
process.exit(failed === 0 ? 0 : 1)
