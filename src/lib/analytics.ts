/** Set NEXT_PUBLIC_GA_MEASUREMENT_ID to turn on Google Analytics. Without it, nothing about it appears. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || null

/** The page address without searches or codes. Null for a page that is private to one customer. */
export function publicAddress(origin: string, pathname: string): string | null {
  if (/^\/(workshop\/job|newsletter|account|checkout|admin|login)(\/|$)/.test(pathname)) return null
  return `${origin}${pathname}`
}

export function removeAnalyticsCookies() {
  const parts = window.location.hostname.split('.')
  for (const name of document.cookie.split(';').map((item) => item.split('=')[0].trim()).filter((item) => /^_ga(_|$)/.test(item))) {
    document.cookie = `${name}=; Max-Age=0; path=/`
    parts.forEach((_, i) => { document.cookie = `${name}=; Max-Age=0; path=/; domain=.${parts.slice(i).join('.')}` })
  }
}

/** The consent banner changes what it asks when analytics is on, so an earlier "yes" does not count. */
export const CONSENT_STORAGE_KEY = GA_ID ? 'pb_cookie_consent_v2' : 'pb_cookie_consent_v1'

function allowedByConsent(): boolean {
  try {
    return Boolean(JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY) || 'null')?.analytics)
  } catch {
    return false
  }
}

/** Loads Google Analytics once. Only ever call this after the visitor has said yes. */
export function startAnalytics(page: string) {
  const w = window as any
  if (!GA_ID || w.gtag) return
  w.dataLayer = []
  // Google's script reads the arguments object itself, so this cannot be an arrow function
  w.gtag = function gtag() { w.dataLayer.push(arguments) } // eslint-disable-line prefer-rest-params
  w.gtag('js', new Date())
  w.gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false })
  const from = document.referrer ? new URL(document.referrer) : null
  w.gtag('config', GA_ID, { send_page_view: false, page_location: page, page_referrer: from && from.origin !== window.location.origin ? from.origin : '' })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
  document.head.append(script)
}

export interface ShopItem { item_id: string; item_name: string; item_brand?: string; price: number; quantity?: number }

/** A shop event. Does nothing without consent. Never pass anything that identifies a person. */
export function track(event: 'view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase' | 'search', params: {
  items?: ShopItem[]; value?: number; transaction_id?: string; search_term?: string
}) {
  if (typeof window === 'undefined' || !GA_ID || !allowedByConsent()) return
  // Checkout pages are never reported by their own address
  startAnalytics(publicAddress(window.location.origin, window.location.pathname) ?? `${window.location.origin}/checkout`)
  ;(window as any).gtag('event', event, params.value === undefined ? params : { currency: 'GBP', ...params })
}
