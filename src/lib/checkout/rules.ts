import { cache } from 'react'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import type { DeliveryRules } from './delivery'

/** Delivery areas and prices as set in admin. Null when they cannot be read. */
export const getDeliveryRules = cache(async (): Promise<DeliveryRules | null> => {
  const db = createSupabaseServiceClient()
  if (!db) return null
  const [zones, rates, settings] = await Promise.all([
    db.from('shipping_zones').select('id, name, postcode_prefixes, sort_order').eq('is_active', true),
    db.from('shipping_methods').select('*').eq('is_active', true),
    db.from('shop_settings').select('*').eq('id', true).maybeSingle(),
  ])
  const error = zones.error ?? rates.error ?? settings.error
  if (error) {
    console.error('[delivery] rules failed', { message: error.message })
    return null
  }
  return {
    zones: (zones.data ?? []).map((row) => ({ id: row.id, name: row.name, prefixes: row.postcode_prefixes ?? [], sortOrder: row.sort_order })),
    rates: (rates.data ?? []).map((row) => ({
      id: row.id, zoneId: row.zone_id, name: row.name, priceGbp: Number(row.base_rate_gbp),
      freeFromGbp: row.free_threshold_gbp === null ? null : Number(row.free_threshold_gbp),
      classes: row.shipping_classes ?? [], notFreeFor: row.excluded_shipping_classes ?? [], perItem: row.per_item,
      daysMin: row.delivery_days_min, daysMax: row.delivery_days_max,
    })),
    collectionEnabled: settings.data?.collection_enabled ?? true,
    supplierBufferDays: settings.data?.supplier_buffer_days ?? 1,
    handoverMinutes: settings.data?.bike_handover_minutes ?? 30,
  }
})
