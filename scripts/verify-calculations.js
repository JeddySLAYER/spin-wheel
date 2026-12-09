/**
 * Vérification manuelle des cas CDC — Sprint 1 (moteur de calcul).
 * Usage : npm run verify:calculations
 */

import {
  calculateProportions,
  sumProportions,
} from '../src/utils/calculateProportions.js'
import { validateConfiguration, canSpin } from '../src/utils/validateConfiguration.js'
import { selectWinner } from '../src/utils/selectWinner.js'
import { calculateAngles, getTargetRotation } from '../src/utils/calculateAngles.js'
import { BEHAVIORS, DISTRIBUTION_MODES } from '../src/utils/defaults.js'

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

function almostEqual(a, b, epsilon = 0.05) {
  return Math.abs(a - b) <= epsilon
}

function el(partial) {
  return {
    id: partial.id,
    name: Object.prototype.hasOwnProperty.call(partial, 'name')
      ? partial.name
      : partial.id,
    initialQuantity: partial.initialQuantity ?? partial.qty ?? 1,
    remainingQuantity: partial.remainingQuantity ?? partial.qty ?? 1,
    distributionMode: partial.distributionMode || DISTRIBUTION_MODES.VARIABLE,
    behavior: partial.behavior || BEHAVIORS.CONSERVE,
    fixedProportion: partial.fixedProportion ?? 0,
    color: partial.color || '#E4572E',
    active: true,
  }
}

function byId(results) {
  return Object.fromEntries(results.map((item) => [item.id, item.proportion]))
}

console.log('\n=== Sprint 1 — vérifications fata / Dynamic Spin Wheel ===\n')

// --- Cas 1 : répartition proportionnelle (§3.1) ---
console.log('Cas 1 — proportionnelle (50 / 30 / 20)')
{
  const elements = [
    el({ id: 'A', qty: 50 }),
    el({ id: 'B', qty: 30 }),
    el({ id: 'C', qty: 20 }),
  ]
  const result = calculateProportions(elements)
  const map = byId(result)
  assert(almostEqual(map.A, 50), 'A = 50 %')
  assert(almostEqual(map.B, 30), 'B = 30 %')
  assert(almostEqual(map.C, 20), 'C = 20 %')
  assert(almostEqual(sumProportions(result), 100), 'somme = 100 %')
}

// --- Cas 2 : mixte CDC (§3.2.2) ---
console.log('\nCas 2 — mixte fixe + variable')
{
  const elements = [
    el({
      id: 'A',
      qty: 10,
      distributionMode: DISTRIBUTION_MODES.FIXED,
      fixedProportion: 20,
      behavior: BEHAVIORS.CONSERVE,
    }),
    el({
      id: 'B',
      qty: 5,
      distributionMode: DISTRIBUTION_MODES.FIXED,
      fixedProportion: 10,
      behavior: BEHAVIORS.CONSERVE,
    }),
    el({ id: 'C', qty: 30 }),
    el({ id: 'D', qty: 20 }),
  ]
  const result = calculateProportions(elements)
  const map = byId(result)
  assert(almostEqual(map.A, 20), 'A fixe = 20 %')
  assert(almostEqual(map.B, 10), 'B fixe = 10 %')
  assert(almostEqual(map.C, 42), 'C variable = 42 %')
  assert(almostEqual(map.D, 28), 'D variable = 28 %')
  assert(almostEqual(sumProportions(result), 100), 'somme = 100 %')
}

// --- Cas 3 : conservation ---
console.log('\nCas 3 — conservation (portion inchangée)')
{
  const elements = [
    el({
      id: 'A',
      initialQuantity: 10,
      remainingQuantity: 9,
      distributionMode: DISTRIBUTION_MODES.FIXED,
      fixedProportion: 20,
      behavior: BEHAVIORS.CONSERVE,
    }),
    el({ id: 'V', qty: 80 }),
  ]
  const result = calculateProportions(elements)
  const map = byId(result)
  assert(almostEqual(map.A, 20), 'A conserve 20 %')
  assert(almostEqual(map.V, 80), 'V = 80 %')
}

// --- Cas 4 : redistribution ---
console.log('\nCas 4 — redistribution (20 % × 9/10 = 18 %)')
{
  const elements = [
    el({
      id: 'A',
      initialQuantity: 10,
      remainingQuantity: 9,
      distributionMode: DISTRIBUTION_MODES.FIXED,
      fixedProportion: 20,
      behavior: BEHAVIORS.REDISTRIBUTE,
    }),
    el({
      id: 'B',
      qty: 5,
      distributionMode: DISTRIBUTION_MODES.FIXED,
      fixedProportion: 10,
      behavior: BEHAVIORS.CONSERVE,
    }),
    el({ id: 'C', qty: 30 }),
    el({ id: 'D', qty: 20 }),
  ]
  const result = calculateProportions(elements)
  const map = byId(result)
  assert(almostEqual(map.A, 18), 'A redistribué = 18 %')
  assert(almostEqual(map.B, 10), 'B = 10 %')
  assert(almostEqual(map.C, 43.2), 'C récupère l’espace = 43.2 %')
  assert(almostEqual(map.D, 28.8), 'D = 28.8 %')
  assert(almostEqual(sumProportions(result), 100), 'somme = 100 %')
}

// --- Cas 5 : élément épuisé ---
console.log('\nCas 5 — élément épuisé hors roue')
{
  const elements = [
    el({ id: 'A', qty: 0, remainingQuantity: 0, initialQuantity: 10 }),
    el({ id: 'B', qty: 30 }),
    el({ id: 'C', qty: 70 }),
  ]
  const result = calculateProportions(elements)
  const map = byId(result)
  assert(map.A === 0, 'A épuisé = 0 %')
  assert(almostEqual(map.B, 30), 'B = 30 %')
  assert(almostEqual(map.C, 70), 'C = 70 %')
  assert(!canSpin([elements[0]]), 'canSpin faux si tout est à 0')
  assert(canSpin(elements), 'canSpin vrai s’il reste des quantités')
}

// --- Cas 6 : validation impossible ---
console.log('\nCas 6 — configuration invalide')
{
  const invalid = validateConfiguration([
    el({
      id: 'A',
      name: '',
      qty: 1,
      distributionMode: DISTRIBUTION_MODES.FIXED,
      fixedProportion: 60,
    }),
    el({
      id: 'B',
      name: 'B',
      qty: 1,
      distributionMode: DISTRIBUTION_MODES.FIXED,
      fixedProportion: 50,
    }),
  ])
  assert(!invalid.valid, 'config rejetée')
  assert(
    invalid.errors.some((error) => error.includes('100')),
    'erreur somme fixes > 100 %',
  )
  assert(
    invalid.errors.some((error) => error.toLowerCase().includes('nom')),
    'erreur nom manquant',
  )

  const duplicate = validateConfiguration([
    el({ id: 'A', name: 'Cadeau', qty: 1 }),
    el({ id: 'B', name: 'cadeau', qty: 1 }),
  ])
  assert(!duplicate.valid, 'doublon de nom rejeté')
  assert(
    duplicate.errors.some((error) => error.toLowerCase().includes('déjà utilisé')),
    'erreur nom déjà utilisé',
  )
}

// --- Cas 7 : selectWinner pondéré ---
console.log('\nCas 7 — selectWinner respecte les proportions')
{
  const elements = [
    el({ id: 'A', qty: 50 }),
    el({ id: 'B', qty: 30 }),
    el({ id: 'C', qty: 20 }),
  ]

  const pickA = selectWinner(elements, { random: () => 0.1 })
  const pickB = selectWinner(elements, { random: () => 0.6 })
  const pickC = selectWinner(elements, { random: () => 0.9 })

  assert(pickA.winner?.id === 'A', 'random 0.10 → A')
  assert(pickB.winner?.id === 'B', 'random 0.60 → B')
  assert(pickC.winner?.id === 'C', 'random 0.90 → C')
  assert(almostEqual(pickA.proportion, 50), 'proportion A snapshot = 50')
}

// --- Cas 8 : angles ---
console.log('\nCas 8 — calculateAngles')
{
  const elements = [
    el({ id: 'A', qty: 50, color: '#E4572E' }),
    el({ id: 'B', qty: 50, color: '#17BEBB' }),
  ]
  const angles = calculateAngles(elements)
  assert(almostEqual(angles[0].sweepAngle, 180), 'A sweep = 180°')
  assert(almostEqual(angles[1].sweepAngle, 180), 'B sweep = 180°')
  assert(almostEqual(angles[1].endAngle - angles[0].startAngle, 360), 'couverture 360°')
  const rotation = getTargetRotation(angles[0], 4)
  assert(rotation >= 4 * 360, 'rotation cible inclut les tours complets')
}

console.log(`\nRésultat : ${passed} OK / ${failed} KO\n`)
process.exit(failed === 0 ? 0 : 1)
