import { assertNotProduction } from './scripts/guard-production.mjs'

// Only the live Vercel deployment may use the production database and live Stripe keys.
if (process.env.VERCEL_ENV !== 'production') {
  assertNotProduction(process.env, 'start or build outside the live deployment')
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
}

export default nextConfig
