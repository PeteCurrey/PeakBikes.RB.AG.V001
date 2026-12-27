/**
 * What a browser may load on our pages. Used by next.config.mjs for public pages, which are stored and
 * so share one policy, and by src/proxy.ts for private pages, where each visit gets its own code.
 * @param {{ nonce?: string, supabaseUrl?: string, analytics?: boolean, development?: boolean }} [options]
 */
export function contentSecurityPolicy({ nonce, supabaseUrl, analytics = false, development = false } = {}) {
  let database = []
  try {
    const { origin, host, protocol } = new URL(supabaseUrl)
    database = [origin, `${protocol === 'https:' ? 'wss' : 'ws'}://${host}`]
  } catch {
    // Not set up: nothing to allow
  }
  const google = analytics && !nonce
  const rules = {
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      ...(nonce ? [`'nonce-${nonce}'`, "'strict-dynamic'"] : ["'unsafe-inline'", 'https://js.stripe.com', 'https://*.js.stripe.com', 'https://checkout.stripe.com']),
      ...(google ? ['https://www.googletagmanager.com'] : []),
      ...(development ? ["'unsafe-eval'"] : []),
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    // Suppliers host product photos on many addresses
    'media-src': ["'self'", 'blob:', ...database.slice(0, 1)],
    'img-src': ["'self'", 'data:', 'blob:', 'https:', ...database.slice(0, 1)],
    'font-src': ["'self'"],
    'connect-src': [
      "'self'", 'https://api.stripe.com', 'https://checkout.stripe.com', ...database,
      ...(google ? ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com'] : []),
      ...(development ? ['ws:'] : []),
    ],
    'frame-src': ['https://js.stripe.com', 'https://*.js.stripe.com', 'https://hooks.stripe.com', 'https://checkout.stripe.com'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  }
  return Object.entries(rules).map(([name, values]) => `${name} ${values.join(' ')}`).join('; ')
}

/** Pages behind a sign-in, and the checkout. */
export const isPrivatePage = (/** @type {string} */ pathname) => /^\/(admin|account|login|checkout)(\/|$)/.test(pathname)

export const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=(), payment=(self "https://js.stripe.com" "https://checkout.stripe.com")' },
  // Browsers ignore this on http, so it is safe in local use
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
]
