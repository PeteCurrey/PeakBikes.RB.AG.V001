import test from 'node:test'
import assert from 'node:assert/strict'
import { annualSaving } from '../../src/lib/customer/membership-plans.ts'

const plans = (month, year) => [{ billing_interval: 'month', price_gbp: month }, { billing_interval: 'year', price_gbp: year }]

test('the annual saving comes from the two prices', () => {
  assert.equal(annualSaving(plans(7.99, 79)), 16.88)
  assert.equal(annualSaving(plans('5.00', '50.00')), 10)
  assert.equal(annualSaving(plans(5, 60)), null)
  assert.equal(annualSaving(plans(5, 50).slice(1)), null)
})
