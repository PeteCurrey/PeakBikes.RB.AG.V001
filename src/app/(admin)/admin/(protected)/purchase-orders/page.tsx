import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { PurchaseOrdersManager } from '@/components/admin/PurchaseOrdersManager'

export const dynamic = 'force-dynamic'

export default async function AdminPurchaseOrdersPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'suppliers:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>suppliers:read</code>
      </div>
    )
  }

  const canWrite = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'suppliers:write')
  let orders: any[] = []
  let suppliers: any[] = []
  let locations: any[] = []
  let variants: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [poRes, supRes, locRes, varRes] = await Promise.all([
        db
          .from('purchase_orders')
          .select(
            `
            *,
            suppliers ( name ),
            stock_locations ( name ),
            purchase_order_items ( id, variant_id, qty_ordered, qty_received, qty_backordered, product_variants ( sku ) )
          `
          )
          .order('created_at', { ascending: false })
          .limit(100),
        db.from('suppliers').select('id, name').eq('is_active', true).order('name'),
        db.from('stock_locations').select('id, name').eq('is_active', true).order('name'),
        db.from('product_variants').select('id, sku, title').eq('is_active', true).limit(200),
      ])
      if (!poRes.error) {
        isDbReady = true
        orders = poRes.data ?? []
        suppliers = supRes.data ?? []
        locations = locRes.data ?? []
        variants = varRes.data ?? []
      }
    }
  }

  return (
    <PurchaseOrdersManager
      initialOrders={orders}
      suppliers={suppliers}
      locations={locations}
      variants={variants}
      canWrite={canWrite}
      isDbReady={isDbReady}
    />
  )
}
