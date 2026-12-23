import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { OrdersManager } from '@/components/admin/OrdersManager'

export const dynamic = 'force-dynamic'

export default async function AdminOrdersPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'orders:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>orders:read</code>
      </div>
    )
  }

  const canFulfil = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'orders:fulfil')
  let orders: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('orders')
        .select('*, order_items(id, sku, product_name, variant_title, qty_ordered, qty_fulfilled, line_kind, supply, cancelled_at), service_bookings(id, booking_reference)')
        .order('created_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        orders = data ?? []
      }
    }
  }

  return <OrdersManager initialOrders={orders} canFulfil={canFulfil} canRefund={!isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'orders:refund')} isDbReady={isDbReady} />
}
