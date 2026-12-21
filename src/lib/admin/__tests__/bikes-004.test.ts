import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addDaysIsoDate,
  computeMaintenanceTaskStatus,
  generateOwnershipReference,
  generateServiceReference,
  normalizeSerialNumber,
} from '../../customer/bikes.ts'

test('CD004: generateOwnershipReference and generateServiceReference formats', () => {
  const bikeRef = generateOwnershipReference()
  const svcRef = generateServiceReference()
  assert.match(bikeRef, /^PB-BIKE-\d{8}-[0-9A-F]{6}$/)
  assert.match(svcRef, /^PB-SVC-\d{8}-[0-9A-F]{6}$/)
})

test('CD004: normalizeSerialNumber trims, uppercases, and handles empty', () => {
  assert.equal(normalizeSerialNumber('  sc-1234-ab  '), 'SC-1234-AB')
  assert.equal(normalizeSerialNumber('   '), null)
  assert.equal(normalizeSerialNumber(null), null)
})

test('CD004: computeMaintenanceTaskStatus distinguishes overdue, due_soon, and upcoming', () => {
  const now = new Date('2026-12-21T00:00:00Z')
  assert.equal(computeMaintenanceTaskStatus('2026-12-10', null, now), 'overdue')
  assert.equal(computeMaintenanceTaskStatus('2026-12-28', null, now), 'due_soon')
  assert.equal(computeMaintenanceTaskStatus('2027-02-01', null, now), 'upcoming')
  assert.equal(computeMaintenanceTaskStatus(null, '2026-12-21', now), 'completed')
})

test('CD004: addDaysIsoDate computes next interval date cleanly', () => {
  assert.equal(addDaysIsoDate('2026-12-01', 30), '2026-12-31')
  assert.equal(addDaysIsoDate('invalid', 30), null)
})
