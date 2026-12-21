import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateOrderTotals,
  computeOrderStatusAfterFulfilment,
  computePaymentStatusAfterRefund,
  checkoutInputSchema,
} from '../orders.ts'
import { SYSTEM_ROLES, hasPermission } from '../permissions.ts'

test('calculateOrderTotals computes UK VAT, discounts, and £50 free shipping threshold', () => {
  // Under £50 -> £4.99 shipping added
  const small = calculateOrderTotals([{ unitPriceGbp: 24, qty: 1, taxRate: 0.2 }])
  assert.equal(small.subtotalGbp, 24)
  assert.equal(small.vatTotalGbp, 4) // 24 - 24/1.2 = 4.00
  assert.equal(small.shippingTotalGbp, 4.99)
  assert.equal(small.totalGbp, 28.99)

  // £50+ with discount -> free shipping
  const bike = calculateOrderTotals([
    { unitPriceGbp: 1200, qty: 1, taxRate: 0.2, discountGbp: 120 },
  ])
  assert.equal(bike.subtotalGbp, 1200)
  assert.equal(bike.discountTotalGbp, 120)
  assert.equal(bike.vatTotalGbp, 180) // 1080 - 1080/1.2 = 180
  assert.equal(bike.shippingTotalGbp, 0)
  assert.equal(bike.totalGbp, 1080)

  // Configurable shipping rule with higher threshold & excluded shipping class
  const customRule = {
    baseRateGbp: 9.99,
    freeThresholdGbp: 2000,
    excludedShippingClasses: ['oversized_ebike'],
  }
  const excluded = calculateOrderTotals(
    [{ unitPriceGbp: 2500, qty: 1, taxRate: 0.2, shippingClass: 'oversized_ebike' }],
    customRule
  )
  assert.equal(excluded.shippingTotalGbp, 9.99)
  assert.equal(excluded.totalGbp, 2509.99)
})

test('computeOrderStatusAfterFulfilment handles partial and full fulfilment', () => {
  assert.equal(
    computeOrderStatusAfterFulfilment([{ qtyOrdered: 2, qtyFulfilled: 0 }]),
    'confirmed'
  )
  assert.equal(
    computeOrderStatusAfterFulfilment([
      { qtyOrdered: 2, qtyFulfilled: 1 },
      { qtyOrdered: 1, qtyFulfilled: 0 },
    ]),
    'partially_fulfilled'
  )
  assert.equal(
    computeOrderStatusAfterFulfilment([
      { qtyOrdered: 2, qtyFulfilled: 2 },
      { qtyOrdered: 1, qtyFulfilled: 1 },
    ]),
    'fulfilled'
  )
})

test('computePaymentStatusAfterRefund enforces refund ceiling and partial/full states', () => {
  const partial = computePaymentStatusAfterRefund({
    orderTotalGbp: 100,
    alreadyRefundedGbp: 0,
    newRefundGbp: 40,
  })
  assert.equal(partial.nextPaymentStatus, 'partially_refunded')
  assert.equal(partial.totalRefundedGbp, 40)

  const full = computePaymentStatusAfterRefund({
    orderTotalGbp: 100,
    alreadyRefundedGbp: 40,
    newRefundGbp: 60,
  })
  assert.equal(full.nextPaymentStatus, 'refunded')

  assert.throws(() =>
    computePaymentStatusAfterRefund({
      orderTotalGbp: 100,
      alreadyRefundedGbp: 40,
      newRefundGbp: 70,
    })
  )
})

test('checkoutInputSchema requires idempotencyKey and valid shipping address', () => {
  const res = checkoutInputSchema.safeParse({
    idempotencyKey: 'chk-123456',
    customerEmail: 'rider@peakbikes.co.uk',
    customerName: 'Alex Rider',
    shippingAddress: {
      line1: '12 Trail Way',
      city: 'Sheffield',
      postcode: 'S1 2AB',
      country: 'GB',
    },
    items: [{ variantId: '11111111-1111-4111-8111-111111111111', qty: 1 }],
  })
  assert.equal(res.success, true)
})

test('RBAC separates orders:fulfil from orders:refund', () => {
  const fulfilment = SYSTEM_ROLES.fulfilment_staff.permissions
  const cs = SYSTEM_ROLES.customer_service_manager.permissions

  assert.equal(hasPermission(fulfilment, 'orders:fulfil'), true)
  assert.equal(hasPermission(fulfilment, 'orders:refund'), false)

  assert.equal(hasPermission(cs, 'orders:refund'), true)
  assert.equal(hasPermission(cs, 'orders:fulfil'), false)
})
