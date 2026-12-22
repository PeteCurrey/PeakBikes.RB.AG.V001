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

const firedKeys = new Set<string>()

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
