import test from 'node:test'
import assert from 'node:assert/strict'
import Stripe from 'stripe'
import { verifyAndParseStripeWebhook } from '../../payments/stripe-webhook.ts'
import {
  assertCustomerOwnsDocument,
  buildPrivateDocumentPath,
  validateCustomerDocumentFile,
} from '../../storage/customer-documents.ts'
import { hasPermission, SYSTEM_ROLES } from '../permissions.ts'

const TEST_SECRET = 'whsec_test_peak_bikes_001a_secret_key'
const TEST_ORDER_ID = '11111111-1111-4111-8111-111111111111'
const stripe = new Stripe('sk_test_peak_bikes_001a')

function signPayload(payloadObj: unknown, timestamp?: number): { rawBody: string; sig: string } {
  const rawBody = JSON.stringify(payloadObj)
  const sig = stripe.webhooks.generateTestHeaderString({
    payload: rawBody,
    secret: TEST_SECRET,
    timestamp,
  })
  return { rawBody, sig }
}

test('1. Stripe webhook accepts valid cryptographic signature for payment_intent.succeeded', () => {
  const { rawBody, sig } = signPayload({
    id: 'evt_test_valid_001',
    object: 'event',
    type: 'payment_intent.succeeded',
    data: {
      object: {
        id: 'pi_test_001',
        object: 'payment_intent',
        amount: 249900,
        amount_received: 249900,
        metadata: { order_id: TEST_ORDER_ID },
      },
    },
  })

  const res = verifyAndParseStripeWebhook({
    rawBody,
    signatureHeader: sig,
    webhookSecret: TEST_SECRET,
  })

  assert.equal(res.ok, true)
  if (res.ok) {
    assert.equal(res.signatureVerified, true)
    assert.equal(res.payload.providerEventId, 'evt_test_valid_001')
    assert.equal(res.payload.orderId, TEST_ORDER_ID)
    assert.equal(res.payload.paymentIntentId, 'pi_test_001')
    assert.equal(res.payload.eventType, 'payment_succeeded')
    assert.equal(res.payload.amountGbp, 2499)
  }
})

test('2. Stripe webhook rejects missing signature header with 401', () => {
  const res = verifyAndParseStripeWebhook({
    rawBody: '{}',
    signatureHeader: null,
    webhookSecret: TEST_SECRET,
  })
  assert.equal(res.ok, false)
  if (!res.ok) {
    assert.equal(res.status, 401)
    assert.equal(res.code, 'missing_signature')
  }
})

test('3. Stripe webhook rejects forged/invalid signature and tampered body with 401', () => {
  const { rawBody, sig } = signPayload({
    id: 'evt_test_tamper_001',
    object: 'event',
    type: 'payment_intent.succeeded',
    data: {
      object: {
        id: 'pi_test_002',
        amount: 1000,
        metadata: { order_id: TEST_ORDER_ID },
      },
    },
  })

  // Forged signature header
  const forged = verifyAndParseStripeWebhook({
    rawBody,
    signatureHeader: 't=1700000000,v1=deadbeefdeadbeefdeadbeefdeadbeef',
    webhookSecret: TEST_SECRET,
  })
  assert.equal(forged.ok, false)
  if (!forged.ok) assert.equal(forged.code, 'invalid_signature')

  // Valid signature but tampered raw body
  const tampered = verifyAndParseStripeWebhook({
    rawBody: rawBody.replace('1000', '1'),
    signatureHeader: sig,
    webhookSecret: TEST_SECRET,
  })
  assert.equal(tampered.ok, false)
  if (!tampered.ok) assert.equal(tampered.code, 'invalid_signature')
})

test('4. Stripe webhook rejects expired timestamp beyond tolerance', () => {
  const oldTimestamp = Math.floor(Date.now() / 1000) - 600 // 10 minutes old (> 300s tolerance)
  const { rawBody, sig } = signPayload(
    {
      id: 'evt_test_expired_001',
      object: 'event',
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_test_003',
          amount: 5000,
          metadata: { order_id: TEST_ORDER_ID },
        },
      },
    },
    oldTimestamp
  )

  const res = verifyAndParseStripeWebhook({
    rawBody,
    signatureHeader: sig,
    webhookSecret: TEST_SECRET,
    toleranceSeconds: 300,
  })
  assert.equal(res.ok, false)
  if (!res.ok) {
    assert.equal(res.status, 401)
    assert.equal(res.code, 'invalid_signature')
  }
})

test('5. Stripe webhook fails closed when STRIPE_WEBHOOK_SECRET is missing', () => {
  const res = verifyAndParseStripeWebhook({
    rawBody: '{}',
    signatureHeader: 't=1,v1=abc',
    webhookSecret: '',
  })
  assert.equal(res.ok, false)
  if (!res.ok) {
    assert.equal(res.status, 500)
    assert.equal(res.code, 'webhook_secret_missing')
  }
})

test('6. Stripe webhook maps checkout.session.expired to reservation_expired', () => {
  const { rawBody, sig } = signPayload({
    id: 'evt_test_sess_exp_001',
    object: 'event',
    type: 'checkout.session.expired',
    data: {
      object: {
        id: 'cs_test_001',
        object: 'checkout.session',
        amount_total: 12999,
        metadata: { order_id: TEST_ORDER_ID },
      },
    },
  })

  const res = verifyAndParseStripeWebhook({
    rawBody,
    signatureHeader: sig,
    webhookSecret: TEST_SECRET,
  })
  assert.equal(res.ok, true)
  if (res.ok) {
    assert.equal(res.payload.eventType, 'reservation_expired')
    assert.equal(res.payload.amountGbp, 129.99)
  }
})

test('7. Private customer document validation blocks unsupported MIME, oversize, and path traversal', () => {
  const okPdf = validateCustomerDocumentFile({
    name: '../invoices/INV-1001.pdf',
    type: 'application/pdf',
    size: 1024,
  })
  assert.equal(okPdf.ok, true)
  if (okPdf.ok) {
    assert.equal(okPdf.safeFileName, 'inv-1001.pdf')
    const path = buildPrivateDocumentPath({
      orderId: TEST_ORDER_ID,
      docType: 'invoice',
      safeFileName: okPdf.safeFileName,
      timestampMs: 1700000000000,
    })
    assert.equal(path, `orders/${TEST_ORDER_ID}/invoice/1700000000000-inv-1001.pdf`)
  }

  const badMime = validateCustomerDocumentFile({
    name: 'script.html',
    type: 'text/html',
    size: 200,
  })
  assert.equal(badMime.ok, false)

  const tooBig = validateCustomerDocumentFile({
    name: 'huge.pdf',
    type: 'application/pdf',
    size: 20 * 1024 * 1024,
  })
  assert.equal(tooBig.ok, false)
})

test('8. Cross-customer document ownership assertion blocks other customers', () => {
  assert.doesNotThrow(() =>
    assertCustomerOwnsDocument({
      documentCustomerId: 'cust-a',
      authenticatedCustomerId: 'cust-a',
    })
  )

  assert.throws(() =>
    assertCustomerOwnsDocument({
      documentCustomerId: 'cust-a',
      authenticatedCustomerId: 'cust-b',
    })
  )

  assert.throws(() =>
    assertCustomerOwnsDocument({
      documentCustomerId: null,
      authenticatedCustomerId: 'cust-b',
    })
  )
})

test('9. Admin cost-price RBAC permissions remain strictly scoped', () => {
  assert.equal(hasPermission(SYSTEM_ROLES.owner.permissions, 'products:cost_read'), true)
  assert.equal(hasPermission(SYSTEM_ROLES.inventory_manager.permissions, 'products:cost_read'), true)
  assert.equal(hasPermission(SYSTEM_ROLES.catalogue_manager.permissions, 'products:cost_read'), false)
  assert.equal(hasPermission(SYSTEM_ROLES.customer_service_manager.permissions, 'products:cost_read'), false)
  assert.equal(hasPermission(SYSTEM_ROLES.read_only.permissions, 'products:cost_read'), false)
})
