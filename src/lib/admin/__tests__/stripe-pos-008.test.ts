import test from 'node:test'
import assert from 'node:assert/strict'
import Stripe from 'stripe'
import { computeVatBreakdownFromGross, formatVatDisplayPrice } from '../../pricing/vat.ts'
import { buildOrderCheckoutLineItems, toPence } from '../../payments/stripe-client.ts'
import { verifyAndParseStripeWebhook } from '../../payments/stripe-webhook.ts'

test('CD008: VAT breakdown computes £1,200 inc 20% VAT -> £1,000 net + £200 VAT and zero-rated', () => {
  const std = computeVatBreakdownFromGross(1200, 0.2)
  assert.equal(std.grossGbp, 1200)
  assert.equal(std.netGbp, 1000)
  assert.equal(std.vatGbp, 200)

  const zero = computeVatBreakdownFromGross(100, 0)
  assert.equal(zero.grossGbp, 100)
  assert.equal(zero.netGbp, 100)
  assert.equal(zero.vatGbp, 0)

  const exc = formatVatDisplayPrice({ grossGbp: 1200, vatRate: 0.2, mode: 'exc_vat' })
  assert.equal(exc.displayGbp, 1000)
  assert.equal(exc.label, 'ex. VAT')
  assert.equal(exc.breakdown.grossGbp, 1200)
})

test('CD008: buildOrderCheckoutLineItems matches authoritative GBP total in pence', () => {
  const lines = buildOrderCheckoutLineItems({
    orderNumber: 'PB-100001',
    totalGbp: 1204.99,
    subtotalGbp: 1200,
    shippingTotalGbp: 4.99,
    discountTotalGbp: 0,
    items: [
      { product_name: 'Peak Trail 29', variant_title: 'L', qty_ordered: 1, line_total_gbp: 1200 },
    ],
  })
  const sum = lines.reduce(
    (s, l) => s + (l.price_data?.unit_amount ?? 0) * (l.quantity ?? 1),
    0
  )
  assert.equal(sum, toPence(1204.99))

  const discounted = buildOrderCheckoutLineItems({
    orderNumber: 'PB-100002',
    totalGbp: 900,
    subtotalGbp: 1000,
    shippingTotalGbp: 0,
    discountTotalGbp: 100,
    items: [{ product_name: 'Wheelset', variant_title: '29', qty_ordered: 1, line_total_gbp: 1000 }],
  })
  assert.equal(discounted[0].price_data?.unit_amount, 90000)
})

test('CD008: verifyAndParseStripeWebhook handles async checkout & charge.refunded', () => {
  const stripe = new Stripe('sk_test_unit_008')
  const secret = 'whsec_test_008'

  const asyncFailPayload = JSON.stringify({
    id: 'evt_async_fail_008',
    object: 'event',
    type: 'checkout.session.async_payment_failed',
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: 'cs_test_1',
        payment_intent: 'pi_test_1',
        amount_total: 120000,
        metadata: { order_id: '11111111-1111-4111-8111-111111111111' },
      },
    },
  })
  const header1 = stripe.webhooks.generateTestHeaderString({ payload: asyncFailPayload, secret })
  const res1 = verifyAndParseStripeWebhook({
    rawBody: asyncFailPayload,
    signatureHeader: header1,
    webhookSecret: secret,
  })
  assert.equal(res1.ok, true)
  if (res1.ok) assert.equal(res1.payload.eventType, 'payment_failed')

  const refundPayload = JSON.stringify({
    id: 'evt_refund_008',
    object: 'event',
    type: 'charge.refunded',
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: 'ch_test_1',
        payment_intent: 'pi_test_1',
        amount_refunded: 5000,
        metadata: { order_id: '11111111-1111-4111-8111-111111111111' },
      },
    },
  })
  const header2 = stripe.webhooks.generateTestHeaderString({ payload: refundPayload, secret })
  const res2 = verifyAndParseStripeWebhook({
    rawBody: refundPayload,
    signatureHeader: header2,
    webhookSecret: secret,
  })
  assert.equal(res2.ok, true)
  if (res2.ok) {
    assert.equal(res2.payload.eventType, 'refund_succeeded')
    assert.equal(res2.payload.amountGbp, 50)
  }
})
