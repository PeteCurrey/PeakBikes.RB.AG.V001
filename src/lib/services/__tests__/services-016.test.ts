import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BOOKING_STATUSES,
  buildDuplicateGuardKey,
  canCustomerModifyBooking,
  customerBookingActionSchema,
  formatServiceDuration,
  formatServicePrice,
  generateBookingReference,
  serviceBookingCreateSchema,
} from '../shared.ts'

function normalizeUkPostcode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, ' ')
}

function extractOutwardPrefix(raw: string): string {
  const compact = raw.trim().toUpperCase().replace(/\s+/g, '')
  if (compact.length <= 3) return compact
  if (/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(compact)) {
    return compact.slice(0, -3)
  }
  return compact
}

test('UK postcode normalization & outward prefix extraction', () => {
  assert.equal(normalizeUkPostcode('  s41   7jd '), 'S41 7JD')
  assert.equal(extractOutwardPrefix('S41 7JD'), 'S41')
  assert.equal(extractOutwardPrefix('de45 1ab'), 'DE45')
  assert.equal(extractOutwardPrefix('DE4 3XY'), 'DE4')
})

test('Service booking reference & duplicate guard generation', () => {
  const ref = generateBookingReference()
  assert.match(ref, /^PB-BK-\d{8}-[0-9A-F]{6}$/)

  const keyA = buildDuplicateGuardKey({
    channel: 'mobile',
    email: 'Rider@Example.com',
    bikeKey: 'mtb-santa-cruz',
    serviceTitle: 'Mobile Essential',
    dateKey: '2026-12-28',
  })
  const keyB = buildDuplicateGuardKey({
    channel: 'MOBILE',
    email: 'rider@example.com ',
    bikeKey: 'MTB-SANTA-CRUZ',
    serviceTitle: 'mobile essential',
    dateKey: '2026-12-28',
  })
  assert.equal(keyA, keyB)
})

test('Booking validation enforces mobile location & schedule requirements', () => {
  const invalidMobile = serviceBookingCreateSchema.safeParse({
    channel: 'mobile',
    customerName: 'Alex Rider',
    customerEmail: 'alex@example.com',
    customerPhone: '07700900123',
    bikeType: 'mtb',
    selectedServiceTitle: 'Mobile Essential',
    issueDescription: 'Brakes need bleeding and gear indexing.',
    requestedDate: '2026-12-30',
  })
  assert.equal(invalidMobile.success, false)

  const validMobile = serviceBookingCreateSchema.safeParse({
    channel: 'mobile',
    customerName: 'Alex Rider',
    customerEmail: 'alex@example.com',
    customerPhone: '07700900123',
    bikeType: 'mtb',
    selectedServiceTitle: 'Mobile Essential',
    issueDescription: 'Brakes need bleeding and gear indexing.',
    requestedDate: '2026-12-30',
    servicePostcode: 'S41 7JD',
    serviceAddressLine1: 'Unit 2 Old Brick Works Lane',
    serviceCity: 'Chesterfield',
  })
  assert.equal(validMobile.success, true)

  const missingDateAndSlot = serviceBookingCreateSchema.safeParse({
    channel: 'workshop',
    customerName: 'Alex Rider',
    customerEmail: 'alex@example.com',
    customerPhone: '07700900123',
    bikeType: 'mtb',
    selectedServiceTitle: 'Essential',
    issueDescription: 'Annual safety check and drivetrain inspection.',
  })
  assert.equal(missingDateAndSlot.success, false)

  const validWorkshop = serviceBookingCreateSchema.safeParse({
    channel: 'workshop',
    customerName: 'Alex Rider',
    customerEmail: 'alex@example.com',
    customerPhone: '07700900123',
    bikeType: 'mtb',
    selectedServiceTitle: 'Essential',
    issueDescription: 'Annual safety check and drivetrain inspection.',
    requestedDate: '2026-12-30',
  })
  assert.equal(validWorkshop.success, true)
})

test('Service pricing & duration formatters respect confirmation & pricing modes', () => {
  assert.equal(formatServicePrice(null, false, 'quote_only'), 'Available after quotation')
  assert.equal(formatServicePrice(65, false, 'subject_to_inspection'), 'Subject to inspection')
  assert.equal(formatServicePrice(65, true, 'fixed'), '£65.00')
  assert.equal(formatServicePrice(45, true, 'starting_from'), 'From £45.00')
  assert.equal(
    formatServicePrice(80, true, 'subject_to_inspection'),
    '£80.00 (subject to inspection)'
  )

  assert.equal(formatServiceDuration(null, false), 'Confirmed upon booking review')
  assert.equal(formatServiceDuration(45, true), '45 mins')
  assert.equal(formatServiceDuration(90, true), '1 hr 30 mins')
  assert.equal(formatServiceDuration(120, true), '2 hrs')
})

test('Booking statuses & customer modification lifecycle', () => {
  assert.ok(BOOKING_STATUSES.includes('rejected'))
  assert.equal(canCustomerModifyBooking('pending_review'), true)
  assert.equal(canCustomerModifyBooking('confirmed'), true)
  assert.equal(canCustomerModifyBooking('rescheduled'), true)
  assert.equal(canCustomerModifyBooking('in_progress'), false)
  assert.equal(canCustomerModifyBooking('completed'), false)
  assert.equal(canCustomerModifyBooking('cancelled'), false)
  assert.equal(canCustomerModifyBooking('rejected'), false)

  const validReschedule = customerBookingActionSchema.safeParse({
    action: 'reschedule',
    requestedDate: '2027-01-15',
    requestedWindow: 'Morning (08:30 – 12:00)',
  })
  assert.equal(validReschedule.success, true)
})
