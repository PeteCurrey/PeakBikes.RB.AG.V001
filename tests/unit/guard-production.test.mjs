import assert from 'node:assert/strict'
import test from 'node:test'
import { assertNotProduction, findProductionVariables } from '../../scripts/guard-production.mjs'

const PRODUCTION_URL = 'https://eppddahwzrfeavsyxobz.supabase.co'

test('Production Supabase project and live Stripe keys are refused', () => {
  assert.deepEqual(
    findProductionVariables({
      NEXT_PUBLIC_SUPABASE_URL: PRODUCTION_URL,
      STRIPE_SECRET_KEY: 'rk_live_example',
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: '"pk_live_example"',
    }),
    ['NEXT_PUBLIC_SUPABASE_URL', 'STRIPE_SECRET_KEY', 'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY']
  )
  assert.throws(
    () => assertNotProduction({ STRIPE_SECRET_KEY: 'sk_live_example' }, 'seed'),
    (err) => err.message.includes('STRIPE_SECRET_KEY') && !err.message.includes('sk_live_example')
  )
})

test('Staging, test keys and an empty environment are allowed', () => {
  assertNotProduction({}, 'build')
  assertNotProduction(
    { NEXT_PUBLIC_SUPABASE_URL: 'https://staging-ref.supabase.co', STRIPE_SECRET_KEY: 'sk_test_example' },
    'build'
  )
})

test('Only the Cloudflare site build may use the production database, and never live Stripe keys', () => {
  const build = { NEXT_PUBLIC_SUPABASE_URL: PRODUCTION_URL, WORKERS_CI: '1', WORKERS_CI_BRANCH: 'cloudflare-deploy' }
  assertNotProduction(build, 'build')
  assert.throws(() => assertNotProduction({ ...build, WORKERS_CI_BRANCH: 'main' }, 'build'))
  assert.throws(() => assertNotProduction({ ...build, WORKERS_CI: undefined }, 'build'))
  assert.throws(() => assertNotProduction({ ...build, STRIPE_SECRET_KEY: 'sk_live_example' }, 'build'), /STRIPE_SECRET_KEY/)
})
