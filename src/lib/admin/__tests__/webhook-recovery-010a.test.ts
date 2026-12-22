import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildWebhookLeasePayload,
  evaluateWebhookReclaim,
  WEBHOOK_LEASE_TTL_MS,
} from '../../payments/webhook-lease.ts'
import { validateStripeEnvironment } from '../../payments/stripe-client.ts'
import { evaluateSubscriptionAccess } from '../../customer/entitlement-rules.ts'

test('CD010A: webhook lease blocks concurrent worker while valid lease is active', () => {
  const t0 = 1_700_000_000_000
  const lease = buildWebhookLeasePayload('worker-1', t0)
  const decision = evaluateWebhookReclaim(
    { status: 'received', attempts: 1, created_at: new Date(t0).toISOString(), payload: lease },
    t0 + 10_000
  )
  assert.equal(decision.action, 'in_flight')
})

test('CD010A: webhook lease allows reclaim after worker crash / expired lease', () => {
  const t0 = 1_700_000_000_000
  const lease = buildWebhookLeasePayload('worker-crashed', t0)
  const decision = evaluateWebhookReclaim(
    { status: 'received', attempts: 1, created_at: new Date(t0).toISOString(), payload: lease },
    t0 + WEBHOOK_LEASE_TTL_MS + 1_000
  )
  assert.equal(decision.action, 'reclaim')
  if (decision.action === 'reclaim') {
    assert.equal(decision.reason, 'expired_lease')
    assert.equal(decision.nextAttempts, 2)
  }
})

test('CD010A: webhook lease allows retry of failed event and deduplicates processed/duplicate', () => {
  const t0 = 1_700_000_000_000
  const failed = evaluateWebhookReclaim(
    { status: 'failed', attempts: 2, created_at: new Date(t0).toISOString() },
    t0 + 5_000
  )
  assert.equal(failed.action, 'reclaim')
  if (failed.action === 'reclaim') {
    assert.equal(failed.reason, 'failed_retry')
    assert.equal(failed.nextAttempts, 3)
  }

  const processed = evaluateWebhookReclaim(
    { status: 'processed', attempts: 1, created_at: new Date(t0).toISOString() },
    t0 + 5_000
  )
  assert.equal(processed.action, 'already_processed')

  const dup = evaluateWebhookReclaim(
    { status: 'duplicate', attempts: 1, created_at: new Date(t0).toISOString() },
    t0 + 5_000
  )
  assert.equal(dup.action, 'already_processed')
})

test('CD010A: validateStripeEnvironment enforces full 8-cell environment matrix', () => {
  const prevVercel = process.env.VERCEL_ENV
  const prevSecret = process.env.STRIPE_SECRET_KEY
  const prevPk = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

  try {
    // 1. Production + live + live -> Accept
    process.env.VERCEL_ENV = 'production'
    process.env.STRIPE_SECRET_KEY = 'sk_live_prod'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_live_prod'
    assert.equal(validateStripeEnvironment().valid, true)

    // 2. Production + test + test -> Reject
    process.env.STRIPE_SECRET_KEY = 'sk_test_prod'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_prod'
    assert.equal(validateStripeEnvironment().valid, false)

    // 3. Production + mixed -> Reject
    process.env.STRIPE_SECRET_KEY = 'sk_live_prod'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_prod'
    assert.equal(validateStripeEnvironment().valid, false)

    // 4. Staging (preview) + test + test -> Accept
    process.env.VERCEL_ENV = 'preview'
    process.env.STRIPE_SECRET_KEY = 'sk_test_stg'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_stg'
    assert.equal(validateStripeEnvironment().valid, true)

    // 5. Staging (preview) + live + live -> Reject
    process.env.STRIPE_SECRET_KEY = 'sk_live_stg'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_live_stg'
    assert.equal(validateStripeEnvironment().valid, false)

    // 6. Local development + test + test -> Accept
    delete process.env.VERCEL_ENV
    process.env.STRIPE_SECRET_KEY = 'sk_test_dev'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_dev'
    assert.equal(validateStripeEnvironment().valid, true)

    // 7. Local development + live + live -> Reject
    process.env.STRIPE_SECRET_KEY = 'sk_live_dev'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_live_dev'
    assert.equal(validateStripeEnvironment().valid, false)

    // 8. Missing credentials -> Fail closed
    delete process.env.STRIPE_SECRET_KEY
    assert.equal(validateStripeEnvironment().valid, false)
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV = prevVercel
    if (prevSecret === undefined) delete process.env.STRIPE_SECRET_KEY
    else process.env.STRIPE_SECRET_KEY = prevSecret
    if (prevPk === undefined) delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    else process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = prevPk
  }
})

test('CD010A: subscription lifecycle edge cases never grant Plus access to unpaid or expired states', () => {
  const now = new Date('2026-12-21T19:00:00.000Z')

  assert.equal(evaluateSubscriptionAccess({ status: 'incomplete' }, now).hasPlusAccess, false)
  assert.equal(evaluateSubscriptionAccess({ status: 'unpaid' }, now).hasPlusAccess, false)
  assert.equal(evaluateSubscriptionAccess({ status: 'expired' }, now).hasPlusAccess, false)

  // Active within period
  assert.equal(
    evaluateSubscriptionAccess({ status: 'active', currentPeriodEnd: '2027-01-21T19:00:00.000Z' }, now).hasPlusAccess,
    true
  )
  // Active past period end -> revoked
  assert.equal(
    evaluateSubscriptionAccess({ status: 'active', currentPeriodEnd: '2026-12-20T19:00:00.000Z' }, now).hasPlusAccess,
    false
  )
  // Canceled at period end -> retains access until period end, then revoked
  assert.equal(
    evaluateSubscriptionAccess(
      { status: 'canceled', cancelAtPeriodEnd: true, currentPeriodEnd: '2026-12-25T19:00:00.000Z' },
      now
    ).hasPlusAccess,
    true
  )
  assert.equal(
    evaluateSubscriptionAccess(
      { status: 'canceled', cancelAtPeriodEnd: true, currentPeriodEnd: '2026-12-20T19:00:00.000Z' },
      now
    ).hasPlusAccess,
    false
  )
})
