import test from 'node:test'
import assert from 'node:assert/strict'
import { validateStripeEnvironment } from '../../payments/stripe-client.ts'

test('CD010: validateStripeEnvironment fails closed on production/staging key mismatches', () => {
  const prevVercel = process.env.VERCEL_ENV
  const prevSecret = process.env.STRIPE_SECRET_KEY
  const prevPk = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

  try {
    // 1. Staging/dev rejects live keys
    process.env.VERCEL_ENV = 'preview'
    process.env.STRIPE_SECRET_KEY = 'sk_live_staging_forbidden'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_live_staging_forbidden'
    const stagingLive = validateStripeEnvironment()
    assert.equal(stagingLive.valid, false)
    assert.equal(stagingLive.mode, 'mismatch')

    // 2. Staging accepts matching test keys
    process.env.STRIPE_SECRET_KEY = 'sk_test_staging_ok'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_staging_ok'
    const stagingTest = validateStripeEnvironment()
    assert.equal(stagingTest.valid, true)
    assert.equal(stagingTest.mode, 'test')

    // 3. Production rejects test keys
    process.env.VERCEL_ENV = 'production'
    process.env.STRIPE_SECRET_KEY = 'sk_test_prod_forbidden'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_prod_forbidden'
    const prodTest = validateStripeEnvironment()
    assert.equal(prodTest.valid, false)
    assert.equal(prodTest.mode, 'mismatch')

    // 4. Production rejects mixed live secret + test publishable
    process.env.STRIPE_SECRET_KEY = 'sk_live_prod_ok'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_test_mismatch'
    const prodMixed = validateStripeEnvironment()
    assert.equal(prodMixed.valid, false)
    assert.equal(prodMixed.mode, 'mismatch')

    // 5. Production accepts matching live keys
    process.env.STRIPE_SECRET_KEY = 'sk_live_prod_ok'
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = 'pk_live_prod_ok'
    const prodLive = validateStripeEnvironment()
    assert.equal(prodLive.valid, true)
    assert.equal(prodLive.mode, 'live')
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV = prevVercel
    if (prevSecret === undefined) delete process.env.STRIPE_SECRET_KEY
    else process.env.STRIPE_SECRET_KEY = prevSecret
    if (prevPk === undefined) delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    else process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = prevPk
  }
})
