import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeOrderStatusAfterFulfilment,
  computePaymentStatusAfterRefund,
  checkoutInputSchema,
} from '../orders.ts'
import { SYSTEM_ROLES, hasPermission } from '../permissions.ts'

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
