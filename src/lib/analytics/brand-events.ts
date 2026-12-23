'use client'

export type BrandAnalyticsEventName =
  | 'brand_landing_view'
  | 'brand_cta_click'
  | 'project01_cinematic_start'
  | 'project01_stage_view'
  | 'project01_finish_select'
  | 'project01_component_click'
  | 'project01_interest_submit'
  | 'brand_product_click'
  | 'brand_to_cart'
  | 'brand_to_checkout'

const firedKeys = new Set<string>()
const ATTRIBUTION_KEY = 'pb_brand_attribution'
const ATTRIBUTION_TTL_MS = 30 * 60 * 1000

export interface BrandAttribution {
  brand: string
  sourcePage: string
  timestamp: number
}

export function setBrandAttribution(brand: string, sourcePage: string) {
  if (typeof window === 'undefined') return
  try {
    // Optional storage: only with the customer's permission.
    const consent = JSON.parse(window.localStorage.getItem('pb_cookie_consent_v1') ?? 'null')
    if (!consent?.aiPersonalisation) return
    const payload: BrandAttribution = {
      brand,
      sourcePage,
      timestamp: Date.now(),
    }
    window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(payload))
  } catch {
    // ignore storage errors
  }
}

export function getBrandAttribution(): BrandAttribution | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as BrandAttribution
    if (!parsed?.brand || typeof parsed.timestamp !== 'number') return null
    if (Date.now() - parsed.timestamp > ATTRIBUTION_TTL_MS) {
      window.sessionStorage.removeItem(ATTRIBUTION_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function trackBrandEvent(
  event: BrandAnalyticsEventName,
  payload: Record<string, string | number | boolean> = {},
  options: { onceKey?: string; consentGranted?: boolean } = {}
) {
  if (typeof window === 'undefined') return
  if (options.consentGranted === false) return

  if (options.onceKey) {
    const key = `${event}:${options.onceKey}`
    if (firedKeys.has(key)) return
    firedKeys.add(key)
  }

  const record = {
    event,
    timestamp: new Date().toISOString(),
    ...payload,
  }

  const w = window as unknown as { dataLayer?: unknown[] }
  if (Array.isArray(w.dataLayer)) {
    w.dataLayer.push(record)
  }

  window.dispatchEvent(new CustomEvent('pb:brand-analytics', { detail: record }))
}

export function trackBrandConversionEvent(
  event: 'brand_to_cart' | 'brand_to_checkout',
  payload: Record<string, string | number | boolean> = {},
  options: { consentGranted?: boolean } = {}
) {
  const attribution = getBrandAttribution()
  if (!attribution) return
  trackBrandEvent(
    event,
    {
      brand: attribution.brand,
      sourcePage: attribution.sourcePage,
      ...payload,
    },
    options
  )
}
