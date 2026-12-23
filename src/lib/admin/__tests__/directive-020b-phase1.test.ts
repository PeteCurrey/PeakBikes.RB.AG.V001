import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveProductVariant } from '../../storefront/cart-utils.ts'
import { planVariantSync } from '../variant-sync.ts'
import {
  isStripeCheckoutConfigured,
  isValidStripePublishableKeyForMode,
} from '../../payments/stripe-client.ts'

test('020B: resolveProductVariant resolves variantId, sku, and display price by size', () => {
  const product = {
    id: 'prod-1',
    slug: 'enduro-carbon-pro-29',
    name: 'Peak Enduro Carbon Pro 29',
    price: 3999,
    variants: [
      { id: '11111111-1111-4111-8111-111111111101', sku: 'PB-END-S', title: 'S', price: 3999, stockCount: 0, optionValues: { size: 'S' } },
      { id: '11111111-1111-4111-8111-111111111102', sku: 'PB-END-L', title: 'L', price: 4099, stockCount: 3, optionValues: { size: 'L' } },
    ],
  }

  const large = resolveProductVariant(product, 'L')
  assert.equal(large.variantId, '11111111-1111-4111-8111-111111111102')
  assert.equal(large.sku, 'PB-END-L')
  assert.equal(large.displayPrice, 4099)

  // A size that does not exist, or no size at all, never becomes a different size
  assert.equal(resolveProductVariant(product, 'XL').variantId, null)
  assert.equal(resolveProductVariant(product).variantId, null)
  assert.equal(resolveProductVariant(product, 'XL', { id: 'not-a-variant' }).variantId, null)
})

test('020B: planVariantSync preserves existing variant UUIDs, soft-deactivates removed, inserts new', () => {
  const existing = [
    { id: 'aaaa0001-0000-4000-8000-000000000001', sku: 'PB-SKU-S', cost_price_gbp: 1500, is_active: true },
    { id: 'aaaa0001-0000-4000-8000-000000000002', sku: 'PB-SKU-M', cost_price_gbp: 1550, is_active: true },
  ]
  const incoming = [
    // Matched by ID
    { id: 'aaaa0001-0000-4000-8000-000000000001', sku: 'PB-SKU-S', title: 'Small', price_gbp: 2999, stock_count: 4 },
    // Genuinely new variant
    { sku: 'PB-SKU-L', title: 'Large', price_gbp: 2999, stock_count: 2 },
  ]

  const plan = planVariantSync({
    productId: 'prod-uuid',
    existingVariants: existing,
    incomingVariants: incoming,
    canWriteCost: false,
  })

  assert.equal(plan.toUpdate.length, 1)
  assert.equal(plan.toUpdate[0].id, 'aaaa0001-0000-4000-8000-000000000001')
  assert.equal(plan.toUpdate[0].row.cost_price_gbp, 1500)
  assert.equal(plan.toInsert.length, 1)
  assert.equal(plan.toInsert[0].sku, 'PB-SKU-L')
  assert.deepEqual(plan.toDeactivateIds, ['aaaa0001-0000-4000-8000-000000000002'])
})

test('020B: isStripeCheckoutConfigured gates live mode behind STRIPE_LIVE_PAYMENTS_ENABLED', () => {
  const prevEnv = process.env.VERCEL_ENV
  const prevSk = process.env.STRIPE_SECRET_KEY
  const prevPk = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  const prevLiveFlag = process.env.STRIPE_LIVE_PAYMENTS_ENABLED

  try {
    process.env.VERCEL_ENV = 'production'
    process.env.STRIPE_SECRET_KEY = 'sk_live_test_123'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_live_test_123'
    delete process.env.STRIPE_LIVE_PAYMENTS_ENABLED

    const disabledLive = isStripeCheckoutConfigured()
    assert.equal(disabledLive.configured, false)
    assert.equal(disabledLive.mode, 'live')

    process.env.STRIPE_LIVE_PAYMENTS_ENABLED = 'true'
    const enabledLive = isStripeCheckoutConfigured()
    assert.equal(enabledLive.configured, true)
    assert.equal(enabledLive.mode, 'live')

    assert.equal(isValidStripePublishableKeyForMode('pk_live_123', 'live'), true)
    assert.equal(isValidStripePublishableKeyForMode('pk_test_123', 'live'), false)
    assert.equal(isValidStripePublishableKeyForMode('pk_test_123', 'test'), true)
    assert.equal(isValidStripePublishableKeyForMode('pk_live_123', 'test'), false)
  } finally {
    if (prevEnv === undefined) delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV = prevEnv
    if (prevSk === undefined) delete process.env.STRIPE_SECRET_KEY
    else process.env.STRIPE_SECRET_KEY = prevSk
    if (prevPk === undefined) delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    else process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = prevPk
    if (prevLiveFlag === undefined) delete process.env.STRIPE_LIVE_PAYMENTS_ENABLED
    else process.env.STRIPE_LIVE_PAYMENTS_ENABLED = prevLiveFlag
  }
})
