/**
 * Vérification sauvegarde / restauration de configurations.
 * Usage : node scripts/verify-configurations.js
 */

import { createEmptyData, DISTRIBUTION_MODES } from '../src/utils/defaults.js'
import { addElement } from '../src/services/wheelService.js'
import {
  deleteSavedConfiguration,
  restoreConfiguration,
  saveCurrentConfiguration,
} from '../src/services/configurationService.js'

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

console.log('\n=== Configurations sauvegardées fata ===\n')

let data = createEmptyData()
data = addElement(data, {
  name: 'Lot A',
  initialQuantity: 5,
  remainingQuantity: 3,
  distributionMode: DISTRIBUTION_MODES.VARIABLE,
  color: '#E4572E',
}).data
data = addElement(data, {
  name: 'Lot B',
  initialQuantity: 2,
  remainingQuantity: 2,
  distributionMode: DISTRIBUTION_MODES.VARIABLE,
  color: '#17BEBB',
}).data

const saved = saveCurrentConfiguration(data, 'Soirée test', { note: 'demo' })
assert(saved.ok, 'sauvegarde OK')
assert(saved.data.savedConfigurations.length === 1, '1 config stockée')
assert(saved.data.savedConfigurations[0].name === 'Soirée test', 'nom conservé')
data = saved.data

// Modifie la roue courante
data = addElement(data, {
  name: 'Lot C',
  initialQuantity: 1,
  remainingQuantity: 1,
  distributionMode: DISTRIBUTION_MODES.VARIABLE,
  color: '#FFC914',
}).data
assert(data.elements.length === 3, 'roue courante à 3 éléments')

const restoredSnapshot = restoreConfiguration(
  data,
  data.savedConfigurations[0].id,
  'snapshot',
)
assert(restoredSnapshot.ok, 'restauration snapshot OK')
assert(restoredSnapshot.data.elements.length === 2, 'retour à 2 éléments')
assert(restoredSnapshot.data.elements[0].remainingQuantity === 3, 'quantité restante restaurée')
data = restoredSnapshot.data

const restoredInitial = restoreConfiguration(
  data,
  data.savedConfigurations[0].id,
  'initial',
)
assert(restoredInitial.ok, 'restauration initial OK')
assert(restoredInitial.data.elements[0].remainingQuantity === 5, 'quantités initiales remises')
data = restoredInitial.data

const removed = deleteSavedConfiguration(data, data.savedConfigurations[0].id)
assert(removed.ok, 'suppression OK')
assert(removed.data.savedConfigurations.length === 0, 'plus aucune config')

console.log(`\nRésultat : ${passed} OK / ${failed} KO\n`)
process.exit(failed === 0 ? 0 : 1)
