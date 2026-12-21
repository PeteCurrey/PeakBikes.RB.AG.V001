import test from 'node:test'
import assert from 'node:assert/strict'
import {
  adminReturnUpdateSchema,
  adminTicketReplySchema,
  computeReturnableQty,
  customerReturnCreateSchema,
  customerTicketCreateSchema,
  customerTicketReplySchema,
  isOrderEligibleForReturn,
  isValidAdminReturnTransition,
} from '../../customer/services.ts'

test('1. Return eligibility allows confirmed/fulfilled paid orders with remaining returnable qty', () => {
  assert.equal(
    isOrderEligibleForReturn({
      status: 'fulfilled',
      paymentStatus: 'paid',
      items: [{ qtyOrdered: 2, qtyReturned: 0, pendingReturnQty: 1 }],
    }),
    true
  )

  // Unpaid or pending_payment orders are ineligible
  assert.equal(
    isOrderEligibleForReturn({
      status: 'pending_payment',
      paymentStatus: 'unpaid',
      items: [{ qtyOrdered: 1, qtyReturned: 0 }],
    }),
    false
  )

  // Fully returned/pending items are ineligible (duplicate submission protection)
  assert.equal(
    isOrderEligibleForReturn({
      status: 'fulfilled',
      paymentStatus: 'paid',
      items: [{ qtyOrdered: 2, qtyReturned: 1, pendingReturnQty: 1 }],
    }),
    false
  )
})

test('2. Returnable quantity calculation prevents over-returning across partial returns', () => {
  assert.equal(
    computeReturnableQty({ qtyOrdered: 3, qtyReturned: 1, pendingReturnQty: 1 }),
    1
  )
  assert.equal(
    computeReturnableQty({ qtyOrdered: 2, qtyReturned: 2, pendingReturnQty: 1 }),
    0
  )
})

test('3. Admin return status transition matrix enforces controlled lifecycle', () => {
  assert.equal(isValidAdminReturnTransition('submitted', 'under_review'), true)
  assert.equal(isValidAdminReturnTransition('under_review', 'approved'), true)
  assert.equal(isValidAdminReturnTransition('approved', 'refund_processing'), true)
  assert.equal(isValidAdminReturnTransition('refund_processing', 'refunded'), true)

  // Closed returns cannot transition back to approved/refunded
  assert.equal(isValidAdminReturnTransition('closed', 'approved'), false)
  assert.equal(isValidAdminReturnTransition('rejected', 'refunded'), false)
})

test('4. Customer return schema validates reason, notes, and non-empty items', () => {
  const valid = customerReturnCreateSchema.safeParse({
    orderId: '11111111-1111-4111-8111-111111111111',
    reason: 'wrong_size_or_fit',
    customerNotes: 'Frame size is slightly too large for my reach.',
    items: [{ orderItemId: '22222222-2222-4222-8222-222222222222', qty: 1 }],
  })
  assert.equal(valid.success, true)

  const emptyItems = customerReturnCreateSchema.safeParse({
    orderId: '11111111-1111-4111-8111-111111111111',
    reason: 'wrong_size_or_fit',
    customerNotes: 'Frame size is slightly too large.',
    items: [],
  })
  assert.equal(emptyItems.success, false)
})

test('5. Support ticket & reply schemas enforce categories, priority, and internal note flag', () => {
  assert.equal(
    customerTicketCreateSchema.safeParse({
      subject: 'Need torque spec for stem bolts',
      category: 'bike_components',
      priority: 'normal',
      description: 'Could you confirm the recommended Nm torque for the carbon stem faceplate?',
    }).success,
    true
  )

  assert.equal(
    customerTicketReplySchema.safeParse({ body: 'Thanks, I have attached a photo.' }).success,
    true
  )

  assert.equal(
    adminTicketReplySchema.safeParse({
      ticketId: '33333333-3333-4333-8333-333333333333',
      body: 'Internal check: verified serial number in warehouse log.',
      isInternalNote: true,
    }).success,
    true
  )

  assert.equal(
    adminReturnUpdateSchema.safeParse({
      returnId: '44444444-4444-4444-8444-444444444444',
      status: 'approved',
      returnInstructions: 'Please pack in original box.',
    }).success,
    true
  )
})
