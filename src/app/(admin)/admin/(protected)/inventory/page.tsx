import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { readAll, stockRows } from '@/lib/admin/stock'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { InventoryDashboard } from '@/components/admin/InventoryDashboard'

export const dynamic = 'force-dynamic'

export default async function AdminInventoryPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'inventory:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>inventory:read</code>
      </div>
    )
  }

  const perms = ctx.profile?.permissions ?? []
  const canAdjust = !isConfigured || hasPermission(perms, 'inventory:adjust')
  const canReadCost = !isConfigured || hasPermission(perms, 'products:cost_read')

  let levels: any[] = []
  let movements: any[] = []
  let locations: any[] = []
  let brands: any[] = []
  let categories: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [lvlRes, movRes, locRes, bRes, cRes] = await Promise.all([
        readAll((from, to) => db
          .from('product_variants')
          .select(
            `
            id, sku, title, cost_price_gbp, is_active,
            products ( id, name, brand_id, category_id, status ),
            inventory_levels ( id, variant_id, location_id, on_hand, reserved, incoming, damaged, quarantined, available_to_sell, reorder_point )
          `
          )
          .order('sku')
          .order('id')
          .range(from, to)),
        db
          .from('inventory_movements')
          .select('id, movement_type, qty_before, qty_change, qty_after, reason, created_at, product_variants ( sku )')
          .order('created_at', { ascending: false })
          .limit(30),
        db.from('stock_locations').select('id, code, name, is_default').eq('is_active', true),
        db.from('brands').select('id, name').order('name'),
        db.from('categories').select('id, name').order('name'),
      ])

      if (!lvlRes.error) {
        isDbReady = true
                movements = movRes.data ?? []
        locations = locRes.data ?? []
        levels = stockRows(lvlRes.data, locations, canReadCost)
        brands = bRes.data ?? []
        categories = cRes.data ?? []
      }
    }
  }

  return (
    <InventoryDashboard
      initialLevels={levels}
      initialMovements={movements}
      locations={locations}
      brands={brands}
      categories={categories}
      canAdjust={canAdjust}
      canReadCost={canReadCost}
      isDbReady={isDbReady}
    />
  )
}
