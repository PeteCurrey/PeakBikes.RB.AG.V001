import { hasUnprovenClaim, isUnconfirmedWork, provenItems, provenServiceName, provenText } from '@/config/claims'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  formatServiceDuration,
  formatServicePrice,
  SERVICE_BIKE_TYPES,
  type OperationMode,
  type PlanTierCode,
  type PricingMode,
  type ServiceCatalogItem,
  type ServiceCategory,
  type ServiceChannel,
  type ServicePlan,
} from './shared'

export {
  formatServiceDuration,
  formatServicePrice,
  SERVICE_BIKE_TYPES,
  type OperationMode,
  type PlanTierCode,
  type PricingMode,
  type ServiceCatalogItem,
  type ServiceCategory,
  type ServiceChannel,
  type ServicePlan,
}

export function mapPlanRow(row: any): ServicePlan {
  return {
    id: String(row.id),
    slug: String(row.slug),
    tierCode: row.tier_code as PlanTierCode,
    channel: row.channel as ServiceChannel,
    name: String(row.name),
    tagline: String(row.tagline),
    intendedCustomer: String(row.intended_customer),
    recommendedFrequency: String(row.recommended_frequency),
    pricingMode: (row.pricing_mode as PricingMode) || 'quote_only',
    priceGbp: row.price_gbp !== null && row.price_gbp !== undefined ? Number(row.price_gbp) : null,
    isPriceConfirmed: Boolean(row.is_price_confirmed),
    estimatedDurationMinutes:
      row.estimated_duration_minutes !== null && row.estimated_duration_minutes !== undefined
        ? Number(row.estimated_duration_minutes)
        : null,
    isDurationConfirmed: Boolean(row.is_duration_confirmed),
    workshopCapabilityVerified: Boolean(row.workshop_capability_verified),
    inclusions: Array.isArray(row.inclusions_json) ? row.inclusions_json.map(String) : [],
    exclusions: Array.isArray(row.exclusions_json) ? row.exclusions_json.map(String) : [],
    labourNote: String(row.labour_note ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
  }
}

export function mapCatalogRow(row: any): ServiceCatalogItem {
  const cat = Array.isArray(row.service_categories) ? row.service_categories[0] : row.service_categories
  return {
    id: String(row.id),
    categoryId: row.category_id ? String(row.category_id) : null,
    categorySlug: cat?.slug ? String(cat.slug) : null,
    slug: String(row.slug),
    name: String(row.name),
    shortDescription: String(row.short_description),
    symptomsOrReasons: String(row.symptoms_or_reasons ?? ''),
    workInvolves: String(row.work_involved),
    supportedBikeTypes: Array.isArray(row.supported_bike_types) ? row.supported_bike_types.map(String) : [],
    operationMode: row.operation_mode as OperationMode,
    workshopCapabilityVerified: Boolean(row.workshop_capability_verified),
    mobileCapabilityVerified: Boolean(row.mobile_capability_verified),
    partsIncluded: Boolean(row.parts_included),
    partsNote: String(row.parts_note ?? ''),
    pricingMode: (row.pricing_mode as PricingMode) || 'quote_only',
    workshopPriceGbp:
      row.workshop_price_gbp !== null && row.workshop_price_gbp !== undefined
        ? Number(row.workshop_price_gbp)
        : null,
    mobilePriceGbp:
      row.mobile_price_gbp !== null && row.mobile_price_gbp !== undefined
        ? Number(row.mobile_price_gbp)
        : null,
    isPriceConfirmed: Boolean(row.is_price_confirmed),
    estimatedDurationMinutes:
      row.estimated_duration_minutes !== null && row.estimated_duration_minutes !== undefined
        ? Number(row.estimated_duration_minutes)
        : null,
    isDurationConfirmed: Boolean(row.is_duration_confirmed),
    limitations: row.limitations ? String(row.limitations) : null,
    inclusions: Array.isArray(row.inclusions_json) ? row.inclusions_json.map(String) : [],
    exclusions: Array.isArray(row.exclusions_json) ? row.exclusions_json.map(String) : [],
    bookingRequirements: row.booking_requirements ? String(row.booking_requirements) : null,
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
  }
}

export async function getServiceCategories(): Promise<ServiceCategory[]> {
  const db = createSupabaseServiceClient()
  if (!db) {
    console.warn('[services] Supabase service client unavailable for getServiceCategories().')
    return []
  }

  const { data, error } = await db
    .from('service_categories')
    .select('id, slug, name, description, sort_order, is_active')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error) {
    console.warn('[services] Failed to query service_categories:', error.message)
    return []
  }

  return (data ?? []).map((r: any) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    description: r.description ? String(r.description) : null,
    sortOrder: Number(r.sort_order ?? 0),
    isActive: Boolean(r.is_active),
  }))
}

export async function getServicePlans(channel?: ServiceChannel): Promise<ServicePlan[]> {
  const db = createSupabaseServiceClient()
  if (!db) {
    console.warn('[services] Supabase service client unavailable for getServicePlans().')
    return []
  }

  let query = db
    .from('service_plans')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (channel) {
    query = query.eq('channel', channel)
  }

  const { data, error } = await query
  if (error) {
    console.warn('[services] Failed to query service_plans:', error.message)
    return []
  }

  return (data ?? []).map(mapPlanRow).map((plan: ServicePlan) => ({
    ...plan,
    tagline: provenText(plan.tagline),
    inclusions: provenItems(plan.inclusions),
    exclusions: plan.exclusions.filter((item) => !hasUnprovenClaim(item)),
    labourNote: provenText(plan.labourNote),
  }))
}

export async function getServiceCatalog(options?: {
  operationMode?: OperationMode | 'mobile_capable'
}): Promise<ServiceCatalogItem[]> {
  const db = createSupabaseServiceClient()
  if (!db) {
    console.warn('[services] Supabase service client unavailable for getServiceCatalog().')
    return []
  }

  const { data, error } = await db
    .from('service_catalog')
    .select('*, service_categories ( slug, name )')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error) {
    console.warn('[services] Failed to query service_catalog:', error.message)
    return []
  }

  const items = (data ?? [])
    .map(mapCatalogRow)
    .filter((item: ServiceCatalogItem) => !isUnconfirmedWork(item.name))
    .map((item: ServiceCatalogItem) => ({
      ...item,
      name: provenServiceName(item.name),
      symptomsOrReasons: provenText(item.symptomsOrReasons),
      limitations: provenText(item.limitations) || null,
      shortDescription: provenText(item.shortDescription),
      workInvolves: provenText(item.workInvolves),
      partsNote: provenText(item.partsNote),
      inclusions: provenItems(item.inclusions),
    }))
  if (items.length === 0) {
    console.warn('[services] service_catalog returned 0 active rows; rendering explicit empty state.')
  }

  if (options?.operationMode === 'mobile_capable') {
    return items.filter(
      (i) => (i.operationMode === 'mobile_only' || i.operationMode === 'both') && i.mobileCapabilityVerified
    )
  }
  if (options?.operationMode) {
    return items.filter((i) => i.operationMode === options.operationMode)
  }
  return items
}
