/**
 * Stops anything that is not the live deployment from using production services.
 * Used by next.config.mjs, the seed script and the Playwright tests.
 * There is deliberately no override: use the staging project and Stripe test keys.
 */
const PRODUCTION_SUPABASE_REF = 'eppddahwzrfeavsyxobz'

/** Names of the variables that point at production. Never returns values. */
export function findProductionVariables(env) {
  const found = []
  for (const name of ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL', 'SUPABASE_DB_URL', 'DATABASE_URL']) {
    if (env[name]?.includes(PRODUCTION_SUPABASE_REF)) found.push(name)
  }
  if (/^["']?(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY?.trim() ?? '')) found.push('STRIPE_SECRET_KEY')
  if (/^["']?pk_live_/.test(env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? '')) {
    found.push('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY')
  }
  return found
}

export function assertNotProduction(env, action) {
  const found = findProductionVariables(env)
  if (found.length > 0) {
    throw new Error(
      `Refusing to ${action}: ${found.join(', ')} point at production. ` +
        'Use the staging Supabase project and Stripe test keys (see README.md).'
    )
  }
}
