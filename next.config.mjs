import { assertNotProduction } from './scripts/guard-production.mjs'
import { contentSecurityPolicy, SECURITY_HEADERS } from './src/config/security.mjs'

// Only the live Vercel deployment may use live Stripe keys. It and the Cloudflare site may use the production database.
if (process.env.VERCEL_ENV !== 'production') {
  assertNotProduction(process.env, 'start or build outside the live deployment')
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
const noIndex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
const isTestDeployment = Boolean(process.env.VERCEL_ENV) && process.env.VERCEL_ENV !== 'production'

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // A stored page is never shown once it is ten minutes old, even if nobody visited
  expireTime: 600,
  // Off only in tests, where several copies of the site share one build
  experimental: { isrFlushToDisk: process.env.ISR_FLUSH_TO_DISK !== 'false' },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2678400,
    // Only public files in our own storage. Everything else is shown as it is (src/components/ui/Photo.tsx).
    remotePatterns: supabaseUrl ? [new URL('/storage/v1/object/public/**', supabaseUrl)] : [],
  },
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      {
        source: '/((?!admin|account|login|checkout).*)',
        headers: [{
          key: 'Content-Security-Policy',
          value: contentSecurityPolicy({ supabaseUrl, analytics: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()), development: process.env.NODE_ENV === 'development' }),
        }],
      },
      // Search engines should only ever list the real domain
      { source: '/:path*', has: [{ type: 'host', value: '.*\\.(vercel\\.app|workers\\.dev)' }], headers: noIndex },
      ...(isTestDeployment ? [{ source: '/:path*', headers: noIndex }] : []),
    ]
  },
  async redirects() {
    // Pages saved in admin may still point at this old file
    return [{ source: '/peak-bikes-hero.png', destination: '/images/peak-bikes-hero.jpg', permanent: true }]
  },
}

export default nextConfig
