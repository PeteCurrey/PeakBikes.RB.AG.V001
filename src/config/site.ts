/**
 * The one address of this site. Every canonical link, sitemap entry, email link and Stripe return
 * uses it, so set NEXT_PUBLIC_SITE_URL to the domain customers really reach.
 * There is no made-up fallback domain: without the setting, links stay on this deployment.
 */
const vercelAddress = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL?.trim()
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || (vercelAddress ? `https://${vercelAddress}` : 'http://127.0.0.1:3000')).replace(/\/+$/, '')

export const absoluteUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path === '/' ? '' : path}`)
