import test from 'node:test'
import assert from 'node:assert/strict'
import { shopSection, sectionsForProduct } from '../../src/config/shop.ts'
import { parsePostcode, quoteDelivery, standardDelivery, zoneFor } from '../../src/lib/checkout/delivery.ts'
import { fittingFor, fittingJobs, fittingLimit } from '../../src/lib/services/fitting.ts'
import { availability, supplyForQuantity } from '../../src/lib/storefront/availability.ts'
import { listHref, readListState, toCatalogueQuery } from '../../src/lib/storefront/list-query.ts'

const zones = [
  { id: 'main', name: 'UK Mainland', prefixes: [], sortOrder: 1000 },
  { id: 'ni', name: 'Northern Ireland', prefixes: ['BT'], sortOrder: 10 },
  { id: 'high', name: 'the Highlands', prefixes: ['IV', 'KA27', 'PA20-49'], sortOrder: 20 },
]
const rate = (extra) => ({ id: 'r', zoneId: 'main', name: 'Parcel', priceGbp: 4.99, freeFromGbp: 50, classes: ['standard'], notFreeFor: [], perItem: false, daysMin: null, daysMax: null, ...extra })
const rules = { zones, rates: [rate(), rate({ id: 'b', name: 'Bike', priceGbp: 40, freeFromGbp: null, classes: ['bike_freight'], perItem: true, daysMin: 2, daysMax: 4 })], collectionEnabled: true, supplierBufferDays: 1, handoverMinutes: 30 }
const line = (shippingClass, lineTotalGbp, qty = 1, leadTimeDays = 0) => ({ shippingClass, qty, lineTotalGbp, leadTimeDays })

test('postcodes find the right area', () => {
  assert.deepEqual(parsePostcode(' s417jd '), { area: 'S', district: 41, full: true })
  assert.equal(parsePostcode('Chesterfield'), null)
  for (const [postcode, id] of [['S41 7JD', 'main'], ['bt1 1aa', 'ni'], ['KA27 8AA', 'high'], ['KA2 0AA', 'main'], ['PA20 9AA', 'high'], ['PA2 1AA', 'main'], ['PA50 1AA', 'main'], ['IV1 1AA', 'high']]) {
    assert.equal(zoneFor(zones, postcode).id, id, postcode)
  }
})

test('delivery is the dearest single rate, free only when the goods qualify, and never guessed', () => {
  const main = zones[0]
  assert.equal(quoteDelivery(rules, main, [line('standard', 20)]).priceGbp, 4.99)
  assert.equal(quoteDelivery(rules, main, [line('standard', 50)]).priceGbp, 0)
  // A bike and a parcel travel for the bike's price, and two bikes cost two boxes
  assert.equal(quoteDelivery(rules, main, [line('standard', 20), line('bike_freight', 900)]).priceGbp, 40)
  assert.equal(quoteDelivery(rules, main, [line('bike_freight', 1800, 2)]).priceGbp, 80)
  assert.equal(quoteDelivery(rules, zones[1], [line('standard', 20)]).available, false)
  assert.equal(quoteDelivery(rules, main, [line('battery', 20)]).available, false)
  assert.equal(quoteDelivery(rules, null, [line('standard', 20)]).zone, null)
  assert.equal(quoteDelivery(rules, main, [line('standard', 20)]).estimate, null)
  assert.equal(quoteDelivery(rules, main, [line('bike_freight', 900, 1, 5)]).estimate, '7 to 9 days')
  assert.equal(quoteDelivery(rules, main, [line('bike_freight', 900, 1, null)]).estimate, null)
  assert.deepEqual(standardDelivery(rules), { priceGbp: 4.99, freeFromGbp: 50 })
})

const job = (slug, fits, priceGbp, extra = {}) => ({ slug, name: slug, fits, priceGbp, priceType: 'fixed', bookingMode: 'instant', minMinutes: 20, maxMinutes: 30, pairSlug: null, ...extra })
test('fitting: pair price for two, one bike a visit, nothing for jobs without a fixed price', () => {
  const services = [job('tyre-one', 'tyres', 15, { pairSlug: 'tyre-two' }), job('tyre-two', 'tyres', 25), job('chain', 'chains', 20), job('fork', 'forks', 60, { priceType: 'from', bookingMode: 'assessment_first' })]
  const tyres = fittingFor(services, 'tyres')
  const chain = fittingFor(services, 'chains')
  assert.equal(fittingFor(services, 'forks'), null)
  assert.equal(fittingFor(services, null), null)
  assert.deepEqual([fittingLimit(tyres), fittingLimit(chain)], [2, 1])
  assert.deepEqual(fittingJobs([{ offer: tyres, qty: 1 }, { offer: tyres, qty: 1 }, { offer: chain, qty: 3 }]).map((j) => j.slug), ['tyre-two', 'chain'])
  assert.deepEqual(fittingJobs([{ offer: tyres, qty: 1 }]).map((j) => j.slug), ['tyre-one'])
})

test('availability says where it comes from, and a mixed quantity is never split', () => {
  const variant = { supply: 'stock', ownStock: 1, supplierStock: 5, leadTimeDays: 4 }
  assert.match(availability(supplyForQuantity(variant, 1)).label, /^In stock in Chesterfield/)
  assert.equal(availability(supplyForQuantity(variant, 3)).label, 'Available to order, usually 4 days')
  assert.equal(availability({ supply: 'unconfirmed' }).canBuy, false)
  assert.equal(availability({ supply: 'none' }).label, 'Unavailable')
})

test('a list keeps its choices in the address, in one order, and ignores nonsense', () => {
  const section = shopSection('/components/forks')
  const state = readListState(section, { brand: ['shimano', 'dt-swiss'], min: '-5', max: '300', sort: 'drop table', page: '2', nonsense: 'x' })
  assert.equal(listHref(section, state, { page: 2 }), '/components/forks?brand=dt-swiss&brand=shimano&max=300&page=2')
  assert.equal(listHref(section, state), '/components/forks?brand=dt-swiss&brand=shimano&max=300')
  const query = toCatalogueQuery(section, state)
  assert.deepEqual([query.kinds, query.offset, query.sort], [['fork', 'forks'], 24, 'recommended'])
  assert.deepEqual(sectionsForProduct('component', 'chains').map((s) => s.path), ['/components', '/components/groupsets'])
  assert.deepEqual(sectionsForProduct('component', 'unknown-kind').map((s) => s.path), ['/components'])
})
