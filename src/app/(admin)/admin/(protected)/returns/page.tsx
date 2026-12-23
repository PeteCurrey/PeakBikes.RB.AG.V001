import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { ReturnsManager } from '@/components/admin/ReturnsManager'

export const dynamic = 'force-dynamic'

export default async function AdminReturnsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'orders:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>orders:read</code>
      </div>
    )
  }

  const canRefund = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'orders:refund')
  let returns: any[] = []
  let eligibleOrders: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [rRes, oRes] = await Promise.all([
        db
          .from('order_returns')
          .select('*, orders(order_number, customer_email)')
          .order('created_at', { ascending: false })
          .limit(100),
        db
          .from('orders')
          .select('id, order_number, customer_email, order_items(id, sku, product_name, line_kind, cancelled_at)')
          .in('payment_status', ['paid', 'partially_refunded'])
          .order('created_at', { ascending: false })
          .limit(50),
      ])
      if (!rRes.error) {
        isDbReady = true
        returns = rRes.data ?? []
        eligibleOrders = (oRes.data ?? []).map((order: any) => ({
          ...order, order_items: order.order_items.filter((item: any) => item.line_kind === 'product' && !item.cancelled_at),
        }))
      }
    }
  }

  return (
    <ReturnsManager
      initialReturns={returns}
      eligibleOrders={eligibleOrders}
      canRefund={canRefund}
      isDbReady={isDbReady}
    />
  )
}
