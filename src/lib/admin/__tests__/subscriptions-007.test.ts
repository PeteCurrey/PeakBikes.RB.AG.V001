import test from 'node:test'
import assert from 'node:assert/strict'
import Stripe from 'stripe'
import {
  computeSubscriptionVatBreakdown,
  evaluateSubscriptionAccess,
} from '../../customer/entitlement-rules.ts'
import { constructStripeSubscriptionEvent } from '../../payments/stripe-subscription-verify.ts'

test('CD007: evaluateSubscriptionAccess grants active/trialing and denies expired/unpaid', () => {
  const now = new Date('2026-12-21T12:00:00Z')
  assert.equal(
    evaluateSubscriptionAccess({ status: 'active', currentPeriodEnd: '2027-01-21T12:00:00Z' }, now).hasPlusAccess,
    true
  )
  assert.equal(
    evaluateSubscriptionAccess({ status: 'trialing', currentPeriodEnd: '2027-01-04T12:00:00Z' }, now).hasPlusAccess,
    true
  )
  assert.equal(
    evaluateSubscriptionAccess({ status: 'active', currentPeriodEnd: '2026-12-20T12:00:00Z' }, now).hasPlusAccess,
    false
  )
  assert.equal(evaluateSubscriptionAccess({ status: 'expired' }, now).hasPlusAccess, false)
  assert.equal(evaluateSubscriptionAccess(null, now).hasPlusAccess, false)
})

test('CD007: evaluateSubscriptionAccess enforces time-limited grace period and period-end cancel', () => {
  const now = new Date('2026-12-21T12:00:00Z')
  assert.equal(
    evaluateSubscriptionAccess({ status: 'past_due', gracePeriodEndsAt: '2026-12-23T12:00:00Z' }, now).hasPlusAccess,
    true
  )
  assert.equal(
    evaluateSubscriptionAccess({ status: 'past_due', gracePeriodEndsAt: '2026-12-20T12:00:00Z' }, now).hasPlusAccess,
    false
  )
  assert.equal(
    evaluateSubscriptionAccess(
      { status: 'canceled', cancelAtPeriodEnd: true, currentPeriodEnd: '2027-01-10T12:00:00Z' },
      now
    ).hasPlusAccess,
    true
  )
  assert.equal(
    evaluateSubscriptionAccess(
      { status: 'canceled', cancelAtPeriodEnd: true, endedAt: '2026-12-21T10:00:00Z', currentPeriodEnd: '2027-01-10T12:00:00Z' },
      now
    ).hasPlusAccess,
    false
  )
})

test('CD007: computeSubscriptionVatBreakdown calculates UK 20% VAT accurately', () => {
  const monthly = computeSubscriptionVatBreakdown(7.99, 0.2)
  assert.equal(monthly.grossAmountGbp, 7.99)
  assert.equal(monthly.netAmountGbp, 6.66)
  assert.equal(monthly.vatAmountGbp, 1.33)

  const annual = computeSubscriptionVatBreakdown(79.0, 0.2)
  assert.equal(annual.grossAmountGbp, 79.0)
  assert.equal(annual.netAmountGbp, 65.83)
  assert.equal(annual.vatAmountGbp, 13.17)
})

test('CD007: constructStripeSubscriptionEvent verifies signature and fails closed on tampering', () => {
  const stripe = new Stripe('sk_test_unit_verify')
  const secret = 'whsec_test_peak_club_007'
  const payload = JSON.stringify({
    id: 'evt_test_007',
    object: 'event',
    type: 'customer.subscription.updated',
    created: Math.floor(Date.now() / 1000),
    data: { object: { id: 'sub_test_123', status: 'active' } },
  })
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret })

  const valid = constructStripeSubscriptionEvent({
    rawBody: payload,
    signatureHeader: header,
    webhookSecret: secret,
  })
  assert.equal(valid.ok, true)

  const tampered = constructStripeSubscriptionEvent({
    rawBody: `${payload} `,
    signatureHeader: header,
    webhookSecret: secret,
  })
  assert.equal(tampered.ok, false)
  if (!tampered.ok) assert.equal(tampered.status, 401)

  const missingSig = constructStripeSubscriptionEvent({
    rawBody: payload,
    signatureHeader: null,
    webhookSecret: secret,
  })
  assert.equal(missingSig.ok, false)
  if (!missingSig.ok) assert.equal(missingSig.status, 401)
})
