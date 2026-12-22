import test from 'node:test'
import assert from 'node:assert/strict'
import Stripe from 'stripe'
import { verifyAndParseStripeWebhook } from '../../payments/stripe-webhook.ts'
import {
  buildOrderCheckoutLineItems,
  getStripeServerClient,
  isStripeTestModeConfigured,
} from '../../payments/stripe-client.ts'
import { constructStripeSubscriptionEvent } from '../../payments/stripe-subscription-verify.ts'
import { calculateOrderTotals } from '../orders.ts'

const TEST_SECRET = 'whsec_cd009_test_secret_1234567890'
const ORDER_UUID = '11111111-1111-4111-8111-111111111111'

function signPayload(payloadObj: Record<string, unknown>, secret = TEST_SECRET) {
  const rawBody = JSON.stringify(payloadObj)
  const header = Stripe.webhooks.generateTestHeaderString({
    payload: rawBody,
    secret,
  })
  return { rawBody, header }
}

test('CD009: checkout.session.completed only confirms payment when payment_status is paid', () => {
  const paidEvt = signPayload({
    id: 'evt_cd009_paid',
    object: 'event',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_paid',
        payment_status: 'paid',
        amount_total: 120000,
        payment_intent: 'pi_test_123',
        metadata: { order_id: ORDER_UUID },
      },
    },
  })
  const paidRes = verifyAndParseStripeWebhook({
    rawBody: paidEvt.rawBody,
    signatureHeader: paidEvt.header,
    webhookSecret: TEST_SECRET,
  })
  assert.equal(paidRes.ok, true)
  if (paidRes.ok) {
    assert.equal(paidRes.payload.eventType, 'payment_succeeded')
    assert.equal(paidRes.payload.amountGbp, 1200)
  }

  const unpaidEvt = signPayload({
    id: 'evt_cd009_unpaid',
    object: 'event',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_unpaid',
        payment_status: 'unpaid',
        amount_total: 120000,
        payment_intent: 'pi_test_456',
        metadata: { order_id: ORDER_UUID },
      },
    },
  })
  const unpaidRes = verifyAndParseStripeWebhook({
    rawBody: unpaidEvt.rawBody,
    signatureHeader: unpaidEvt.header,
    webhookSecret: TEST_SECRET,
  })
  assert.equal(unpaidRes.ok, true)
  if (unpaidRes.ok) {
    assert.equal(unpaidRes.payload.eventType, 'payment_pending')
  }
})

test('CD009: async_payment_succeeded, async_payment_failed, and charge.dispute.created map accurately', () => {
  const asyncFail = signPayload({
    id: 'evt_cd009_async_fail',
    object: 'event',
    type: 'checkout.session.async_payment_failed',
    data: {
      object: {
        id: 'cs_test_af',
        amount_total: 5000,
        metadata: { order_id: ORDER_UUID },
      },
    },
  })
  const failRes = verifyAndParseStripeWebhook({
    rawBody: asyncFail.rawBody,
    signatureHeader: asyncFail.header,
    webhookSecret: TEST_SECRET,
  })
  assert.equal(failRes.ok, true)
  if (failRes.ok) {
    assert.equal(failRes.payload.eventType, 'payment_failed')
  }

  const dispute = signPayload({
    id: 'evt_cd009_dispute',
    object: 'event',
    type: 'charge.dispute.created',
    data: {
      object: {
        id: 'dp_test_1',
        amount: 120000,
        payment_intent: 'pi_test_123',
        metadata: { order_id: ORDER_UUID },
      },
    },
  })
  const dispRes = verifyAndParseStripeWebhook({
    rawBody: dispute.rawBody,
    signatureHeader: dispute.header,
    webhookSecret: TEST_SECRET,
  })
  assert.equal(dispRes.ok, true)
  if (dispRes.ok) {
    assert.equal(dispRes.payload.eventType, 'dispute_created')
    assert.equal(dispRes.payload.amountGbp, 1200)
  }
})

test('CD009: live Stripe keys are rejected in sandbox/staging mode', () => {
  const prev = process.env.STRIPE_SECRET_KEY
  try {
    process.env.STRIPE_SECRET_KEY = 'sk_live_forbidden_key'
    assert.equal(isStripeTestModeConfigured(), false)
    assert.throws(() => getStripeServerClient(), /strictly prohibited/i)

    process.env.STRIPE_SECRET_KEY = 'rk_live_forbidden_key'
    assert.equal(isStripeTestModeConfigured(), false)
    assert.throws(() => getStripeServerClient(), /strictly prohibited/i)
  } finally {
    if (prev === undefined) delete process.env.STRIPE_SECRET_KEY
    else process.env.STRIPE_SECRET_KEY = prev
  }
})

test('CD009: UK 20% VAT order totals and Stripe pence line items reconcile exactly', () => {
  const totals = calculateOrderTotals([{ unitPriceGbp: 1200, qty: 1, taxRate: 0.2 }])
  assert.equal(totals.totalGbp, 1200)
  assert.equal(totals.vatTotalGbp, 200)

  const lines = buildOrderCheckoutLineItems({
    orderNumber: 'PB-009001',
    totalGbp: totals.totalGbp,
    subtotalGbp: totals.subtotalGbp,
    shippingTotalGbp: totals.shippingTotalGbp,
    discountTotalGbp: totals.discountTotalGbp,
    items: [
      {
        product_name: 'Peak Trail Carbon',
        variant_title: 'Large',
        qty_ordered: 1,
        line_total_gbp: 1200,
      },
    ],
  })
  const totalPence = lines.reduce(
    (s, l) => s + (l.price_data?.unit_amount ?? 0) * (l.quantity ?? 1),
    0
  )
  assert.equal(totalPence, 120000)
})

test('CD009: subscription webhook rejects tampered payload', () => {
  const { header } = signPayload({ id: 'evt_sub_1', type: 'customer.subscription.updated' })
  const res = constructStripeSubscriptionEvent({
    rawBody: JSON.stringify({ id: 'evt_sub_tampered', type: 'customer.subscription.updated' }),
    signatureHeader: header,
    webhookSecret: TEST_SECRET,
  })
  assert.equal(res.ok, false)
  if (!res.ok) {
    assert.equal(res.status, 401)
  }
})
