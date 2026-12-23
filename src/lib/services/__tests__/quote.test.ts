import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canCustomerModifyBooking, formatServiceDuration, formatServicePrice, generateBookingReference, quoteWork, searchServices,
  type Quote, type QuoteOptions, type WorkshopService,
} from '../shared.ts'
import { serviceBookingCreateSchema } from '../booking-schema.ts'

const job = (slug: string, priceGbp: number, extra: Partial<WorkshopService> = {}): WorkshopService => ({
  id: slug, slug, name: slug, category: 'tyres', summary: '', symptoms: [], included: [], extra: [], bikeTypes: ['mtb'], mobile: true, priceGbp,
  mobilePriceGbp: null, priceType: 'fixed', minMinutes: 20, maxMinutes: 30, bookingMode: 'instant', fits: null, freeFittingWith: [], packagePrices: {},
  pairSlug: null, alsoKnownAs: [], ...extra,
})
const services = [
  job('performance-service', 149, { category: 'packages', maxMinutes: 240 }),
  job('standard-service', 99, { category: 'packages', maxMinutes: 120 }),
  job('tyre-single', 15, { pairSlug: 'tyre-pair', symptoms: ['flat tyre'] }),
  job('tyre-pair', 25, { maxMinutes: 45 }),
  job('chain', 20, { freeFittingWith: ['performance-service'] }),
  job('bleed-pair', 65, { packagePrices: { 'performance-service': 45 } }),
  job('gear-setup', 25, { packagePrices: { 'performance-service': 0 } }),
  job('bearing-press', 60, { priceType: 'from', bookingMode: 'assessment_first', mobile: false }),
  job('labour', 50, { bookingMode: 'staff_only' }),
  job('fork-service', 100, { bookingMode: 'hidden_until_capability_confirmed' }),
]
const quote = (slugs: string[], options: Partial<QuoteOptions> = {}) => quoteWork(services, slugs, { channel: 'workshop', assessmentMinutes: 30, ...options }) as Quote
const refused = (slugs: string[], options: Partial<QuoteOptions> = {}) => 'error' in quote(slugs, options)

test('two of the same job are charged, and timed, as a pair', () => {
  const both = quote(['tyre-single', 'tyre-single'])
  assert.deepEqual([both.totalGbp, both.minutes, both.title], [25, 45, 'tyre-pair'])
  assert.equal(quote(['tyre-single', 'tyre-pair']).totalGbp, 25)
})

test('a package is never charged twice for work it covers', () => {
  const total = quote(['performance-service', 'bleed-pair', 'gear-setup'])
  assert.deepEqual(total.lines.map((line) => line.priceGbp), [149, 45, 0])
  assert.equal(total.lines[1].listPriceGbp, 65)
  assert.equal(quote(['standard-service', 'bleed-pair']).totalGbp, 164)
  assert.ok(refused(['performance-service', 'standard-service']))
})

test('fitting is free only with the right package and a part bought from us', () => {
  assert.equal(quote(['performance-service', 'chain'], { boughtPartFor: ['chain'] }).totalGbp, 149)
  assert.equal(quote(['performance-service', 'chain']).totalGbp, 169)
  assert.equal(quote(['standard-service', 'chain'], { boughtPartFor: ['chain'] }).totalGbp, 119)
  assert.equal(quote(['chain'], { boughtPartFor: ['chain'] }).totalGbp, 20)
})

test('a mobile visit has one call-out fee and a £49 minimum', () => {
  const area = { travelSurchargeGbp: 20, minimumBookingGbp: 49 }
  assert.equal(quote(['standard-service'], { channel: 'mobile', area }).totalGbp, 119)
  assert.deepEqual(quote(['tyre-single', 'chain'], { channel: 'mobile', area }).fees.map((fee) => fee.amountGbp), [14, 20])
  assert.ok(refused(['bearing-press'], { channel: 'mobile', area }))
})

test('assessed work books an assessment, and hidden or staff jobs cannot be booked', () => {
  const assessed = quote(['bearing-press'])
  assert.deepEqual([assessed.needsAssessment, assessed.isFrom, assessed.minutes], [true, true, 30])
  for (const slug of ['labour', 'fork-service', 'unknown']) assert.ok(refused([slug]), slug)
  assert.ok(refused([]))
})

test('prices and times are written the way customers read them', () => {
  assert.equal(formatServicePrice(services[1]), '£99')
  assert.equal(formatServicePrice(services[7]), 'From £60')
  assert.equal(formatServicePrice(job('x', 0, { priceType: 'free' })), 'Free')
  assert.match(formatServiceDuration(services[2])!, /20.*30 min/)
})

test('a search finds a job by its symptom', () => {
  assert.equal(searchServices(services, 'flat tyre')[0].slug, 'tyre-single')
  assert.equal(searchServices(services, 'zzzz').length, 0)
})

test('a booking needs a time or a date, and a visit needs an address', () => {
  const base = { channel: 'workshop', services: ['standard-service'], bikeType: 'mtb', customerName: 'Alex', customerEmail: 'a@example.com', customerPhone: '07700900123' }
  const ok = (extra: object) => serviceBookingCreateSchema.safeParse({ ...base, ...extra }).success
  assert.equal(ok({}), false)
  assert.equal(ok({ requestedDate: '2027-01-15', requestedWindow: 'Morning' }), true)
  assert.equal(ok({ startsAt: '2027-01-15T10:00:00+00:00' }), true)
  assert.equal(ok({ channel: 'mobile', startsAt: '2027-01-15T10:00:00Z' }), false)
  assert.equal(ok({ startsAt: '2027-01-15T10:00:00Z', photoPaths: ['../secret.jpg'] }), false)
  assert.match(generateBookingReference(), /^PB-BK-\d{8}-[0-9A-F]{6}$/)
})

test('customers can change a booking until work starts', () => {
  assert.deepEqual(['pending_review', 'confirmed', 'rescheduled', 'checked_in', 'in_progress', 'cancelled'].map(canCustomerModifyBooking), [true, true, true, false, false, false])
})
