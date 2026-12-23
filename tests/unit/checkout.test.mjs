import test from 'node:test'
import assert from 'node:assert/strict'
import { computeOrderVat } from '../../src/lib/checkout/vat.ts'
import { chooseOption, findSelectedVariant, getOptionGroups, isOptionAvailable } from '../../src/lib/storefront/variant-options.ts'
import { bookingEmails, orderEmails, enquiryReceived } from '../../src/lib/email/templates.ts'

test('VAT is worked out after the discount and includes delivery', () => {
  // £100 less £20, plus £4.99 delivery: 1/6 of £84.99
  const r = computeOrderVat([{ grossGbp: 100, taxRate: 0.2 }], 20, 4.99)
  assert.equal(r.lineVatGbp[0], 13.33)
  assert.equal(r.totalVatGbp, 14.16)
})

test('zero-rated goods carry no VAT, and delivery is shared by value', () => {
  assert.equal(computeOrderVat([{ grossGbp: 30, taxRate: 0 }], 0, 4.99).totalVatGbp, 0)
  const mixed = computeOrderVat([{ grossGbp: 60, taxRate: 0.2 }, { grossGbp: 60, taxRate: 0 }], 12, 6)
  assert.deepEqual(mixed.lineVatGbp, [9, 0])
  assert.equal(mixed.shippingVatGbp, 0.5)
})

const v = (id, size, colour, stockCount, price = 10) => ({ id, sku: id, title: `${size} ${colour}`, price, stockCount, optionValues: { size, colour } })
const jersey = { id: 1, price: 10, variants: [v('a', 'S', 'Red', 1), v('b', 'M', 'Red', 0), v('c', 'M', 'Blue', 2)] }

test('options come only from real variants, and a choice must be complete', () => {
  assert.deepEqual(getOptionGroups(jersey).map((g) => [g.key, g.values]), [['size', ['S', 'M']], ['colour', ['Red', 'Blue']]])
  assert.equal(findSelectedVariant(jersey, { size: 'M' }), null)
  assert.equal(findSelectedVariant(jersey, { size: 'M', colour: 'Blue' }).id, 'c')
  assert.equal(findSelectedVariant(jersey, { size: 'S', colour: 'Blue' }), null)
})

test('sold-out combinations cannot be chosen', () => {
  assert.equal(isOptionAvailable(jersey, { size: 'M' }, 1, 'Red'), false)
  assert.equal(isOptionAvailable(jersey, { size: 'M' }, 1, 'Blue'), true)
  assert.deepEqual(chooseOption(jersey, { size: 'S', colour: 'Red' }, 0, 'M'), { size: 'M' })
})

test('variants without option values are chosen by title; one variant needs no choice', () => {
  const p = { id: 2, price: 5, variants: [{ id: 'x', sku: 'x', title: '27.5"', price: 5, stockCount: 1, optionValues: {} }, { id: 'y', sku: 'y', title: '29"', price: 5, stockCount: 1, optionValues: {} }] }
  assert.deepEqual(getOptionGroups(p)[0].values, ['27.5"', '29"'])
  assert.equal(findSelectedVariant(p, { option: '29"' }).id, 'y')
  assert.equal(findSelectedVariant({ id: 3, price: 5, variants: [p.variants[0]] }, {}).id, 'x')
})

test('emails escape customer text, and VAT shows only when registered', () => {
  const order = { order_number: 'PB-1', customer_name: '<b>Eve</b>', total_gbp: 24.99, vat_total_gbp: 4.17, shipping_total_gbp: 4.99, discount_total_gbp: 0, shipping_address: { line1: '1 Test Lane' }, order_items: [{ qty_ordered: 1, product_name: 'Tyre', variant_title: '29"', line_total_gbp: 20 }] }
  const mail = orderEmails.confirmation(order)
  assert.ok(!mail.html.includes('<b>Eve'))
  assert.ok(!/VAT/.test(mail.text))
  assert.match(orderEmails.confirmation(order, true).text, /Includes VAT of: £4\.17/)
  assert.match(mail.text, /Total paid: £24\.99/)
})

test('a request email never says confirmed; an estimate says nothing starts without approval', () => {
  const b = { booking_reference: 'PB-BK-1', customer_name: 'Sam', selected_service_title: 'Test service', bike_type: 'Road', requested_date: '2027-01-05', channel: 'workshop', quoted_labour_gbp: 40, parts_estimate_gbp: 12.5 }
  assert.match(bookingEmails.received(b).text, /not a confirmed appointment/)
  assert.match(bookingEmails.confirmed(b).text, /Tuesday,? 5 January 2027/)
  assert.match(bookingEmails.estimate({ ...b, estimate_lines: [["Brake pads", 40], ["Fitting", 12.5]] }).text, /Total to approve: £52\.50/)
  assert.match(bookingEmails.estimate(b).text, /will not start this work until you approve/)
  assert.ok(enquiryReceived().text.length > 0)
})
