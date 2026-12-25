import type { SupabaseClient } from '@supabase/supabase-js'

const PAGE = 1000

/** Reads every row. Supabase returns 1,000 at most, so a longer list needs several reads. */
export async function readAll(read: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: any }>): Promise<{ data: any[]; error: any }> {
  const rows: any[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await read(from, from + PAGE - 1)
    if (error) return { data: [], error }
    rows.push(...(data ?? []))
    if ((data ?? []).length < PAGE) return { data: rows, error: null }
  }
}

/** Puts the real stock figure on a variant read with its inventory_levels. The stock_count column is out of date. */
export function withStock({ inventory_levels, ...variant }: any) {
  return { ...variant, stock_count: (inventory_levels ?? []).reduce((sum: number, level: any) => sum + Number(level.available_to_sell ?? 0), 0) }
}

/** Every item at every place it is kept. One that has never had stock is listed as none at the main location. */
export function stockRows(variants: any[], locations: { id: string; name: string; is_default?: boolean }[], canReadCost: boolean) {
  const main = locations.find((location) => location.is_default)
  return variants.flatMap(({ inventory_levels, cost_price_gbp, ...rest }: any) => {
    const variant = canReadCost ? { ...rest, cost_price_gbp } : rest
    const levels = inventory_levels ?? []
    if (levels.length > 0) {
      return levels.map((level: any) => ({ ...level, stock_locations: locations.find((location) => location.id === level.location_id) ?? null, product_variants: variant }))
    }
    if (!main || !rest.is_active || rest.products?.status === 'archived') return []
    return [{
      id: `none-${rest.id}`, variant_id: rest.id, location_id: main.id, on_hand: 0, reserved: 0, incoming: 0, damaged: 0, quarantined: 0,
      available_to_sell: 0, reorder_point: null, stock_locations: main, product_variants: variant,
    }]
  })
}

/** Records the opening stock staff typed for new variants, and says so if any of it could not be saved. */
export async function saveOpeningStock(db: SupabaseClient, variants: { id: string; sku: string; stock_count: number | null }[], actorId: string): Promise<string | null> {
  const stocked = variants.filter((variant) => Number(variant.stock_count) > 0)
  if (stocked.length === 0) return null
  const { data: main } = await db.from('stock_locations').select('id').eq('is_default', true).maybeSingle()
  const failed: string[] = []
  for (const variant of stocked) {
    const { error } = main
      ? await db.rpc('adjust_inventory_stock', {
        p_variant_id: variant.id, p_location_id: main.id, p_movement_type: 'stock_correction', p_qty_delta: Number(variant.stock_count),
        p_reason: 'Opening stock', p_actor_id: actorId, p_reference_type: 'manual', p_reference_id: null,
      })
      : { error: { message: 'no default stock location' } }
    if (error) {
      console.error('[admin] opening stock failed', { variantId: variant.id, message: error.message })
      failed.push(variant.sku)
    }
  }
  return failed.length > 0 ? `The opening stock was not saved for ${failed.join(', ')}. Add it under Inventory.` : null
}
