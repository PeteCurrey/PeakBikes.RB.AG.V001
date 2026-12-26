/**
 * Stops anything that is not the live deployment from using production services.
 * Used by next.config.mjs, the seed script and the Playwright tests.
 * There is deliberately no override: use the staging project and Stripe test keys.
 * One exception, approved by Pete on 26 December 2026: Cloudflare's own build of the site may use the
 * production database, because there is no staging project. Live Stripe keys are still refused there.
 */
const PRODUCTION_SUPABASE_REF = 'eppddahwzrfeavsyxobz'

const DATABASE_VARIABLES = ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL', 'SUPABASE_DB_URL', 'DATABASE_URL']

/** Cloudflare sets these two itself while it builds the deployed branch. */
const isCloudflareSiteBuild = (env) => env.WORKERS_CI === '1' && env.WORKERS_CI_BRANCH === 'cloudflare-deploy'

/** Names of the variables that point at production. Never returns values. */
export function findProductionVariables(env) {
  const found = []
  for (const name of DATABASE_VARIABLES) {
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
    .filter((name) => !(isCloudflareSiteBuild(env) && DATABASE_VARIABLES.includes(name)))
  if (found.length > 0) {
    throw new Error(
      `Refusing to ${action}: ${found.join(', ')} point at production. ` +
        'Use the staging Supabase project and Stripe test keys (see README.md).'
    )
  }
}
