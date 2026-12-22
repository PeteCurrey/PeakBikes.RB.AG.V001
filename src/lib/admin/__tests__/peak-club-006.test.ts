import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPeakClubNextActions, RETENTION_EVENT_TYPES } from '../../customer/peak-club-rules.ts'

test('CD006: RETENTION_EVENT_TYPES includes core lifecycle and garage milestones', () => {
  assert.ok(RETENTION_EVENT_TYPES.includes('peak_club_free_activated'))
  assert.ok(RETENTION_EVENT_TYPES.includes('first_bike_registered'))
  assert.ok(RETENTION_EVENT_TYPES.includes('additional_bike_registered'))
  assert.ok(RETENTION_EVENT_TYPES.includes('account_revisited'))
})

test('CD006: buildPeakClubNextActions prompts first bike when garage is empty', () => {
  const actions = buildPeakClubNextActions({
    bikes: [],
    componentBikeIds: new Set(),
    overdueMaintenanceCount: 0,
    firstOverdueBikeId: null,
  })
  assert.equal(actions.length, 1)
  assert.equal(actions[0].id, 'register-first-bike')
})

test('CD006: buildPeakClubNextActions avoids repeating completed serial/component prompts', () => {
  const actions = buildPeakClubNextActions({
    bikes: [
      {
        id: 'b1',
        manufacturer: 'Santa Cruz',
        model: 'Bronson',
        frame_serial_number: 'SC-1234',
        warranty_status: 'recorded',
      },
    ],
    componentBikeIds: new Set(['b1']),
    overdueMaintenanceCount: 0,
    firstOverdueBikeId: null,
  })
  assert.equal(actions.length, 1)
  assert.equal(actions[0].id, 'register-additional-bike')
})
