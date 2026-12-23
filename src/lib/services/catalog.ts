import { provenItems, provenText } from '@/config/claims'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import type { ServiceCategory, WorkshopService } from './shared'

const numberOrNull = (value: unknown) => (value === null || value === undefined ? null : Number(value))
const strings = (value: unknown) => (Array.isArray(value) ? value.map(String) : [])

export function mapServiceRow(row: any): Omit<WorkshopService, 'alsoKnownAs'> {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    category: String(row.service_categories?.slug ?? ''),
    summary: provenText(row.short_description),
    symptoms: String(row.symptoms_or_reasons ?? '').split(';').map((text) => text.trim()).filter(Boolean),
    included: provenItems(strings(row.inclusions_json)),
    // An exclusion may name work we do not do, so it is not checked like a promise
    extra: strings(row.exclusions_json),
    bikeTypes: strings(row.supported_bike_types),
    mobile: row.operation_mode !== 'workshop_only' && Boolean(row.mobile_capability_verified),
    priceGbp: Number(row.workshop_price_gbp),
    mobilePriceGbp: numberOrNull(row.mobile_price_gbp),
    priceType: row.price_type,
    minMinutes: numberOrNull(row.min_minutes),
    maxMinutes: numberOrNull(row.max_minutes),
    bookingMode: row.booking_mode,
    fits: row.fits_product_type ?? null,
    freeFittingWith: strings(row.free_fitting_with),
    packagePrices: row.package_prices ?? {},
    pairSlug: row.pair_slug ?? null,
  }
}

/**
 * Every job a customer may book, with its price. Hidden, staff-only and unpriced rows never
 * leave the server. Returns null when the list cannot be read, so pages can say so.
 */
export async function getWorkshopServices(): Promise<WorkshopService[] | null> {
  const db = createSupabaseServiceClient()
  if (!db) return null
  const { data, error } = await db
    .from('service_catalog')
    .select('*, service_categories ( slug )')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (error) {
    console.error('[services] catalogue failed', { message: error.message })
    return null
  }
  const otherNames = new Map<string, string[]>()
  for (const row of data ?? []) {
    if (row.booking_mode === 'hidden_duplicate') {
      otherNames.set(row.duplicate_of, [...(otherNames.get(row.duplicate_of) ?? []), row.name])
    }
  }
  return (data ?? [])
    .filter((row: any) =>
      ['instant', 'assessment_first'].includes(row.booking_mode) && row.is_price_confirmed && row.workshop_price_gbp !== null && row.max_minutes)
    .map((row: any) => ({ ...mapServiceRow(row), alsoKnownAs: otherNames.get(row.slug) ?? [] }))
}

export async function getServiceCategories(): Promise<ServiceCategory[]> {
  const db = createSupabaseServiceClient()
  if (!db) return []
  const { data, error } = await db
    .from('service_categories')
    .select('slug, name, description')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (error) console.error('[services] categories failed', { message: error.message })
  return data ?? []
}
