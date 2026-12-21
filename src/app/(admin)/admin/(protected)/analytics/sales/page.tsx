import React from 'react'
import { TrendingUp } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { reconcileExecutiveFinancials } from '@/lib/admin/analytics'

export const dynamic = 'force-dynamic'

export default async function SalesAnalyticsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  const canReadCost = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'products:cost_read')
  let summary = reconcileExecutiveFinancials([])
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('orders')
        .select(
          `
          status, payment_status, subtotal_gbp, discount_total_gbp, shipping_total_gbp, vat_total_gbp, total_gbp,
          order_items ( qty_ordered, unit_cost_gbp ),
          order_refunds ( amount_gbp, status )
        `
        )
        .limit(500)

      if (!error) {
        isDbReady = true
        summary = reconcileExecutiveFinancials(
          (data ?? []).map((o: any) => ({
            status: o.status,
            paymentStatus: o.payment_status,
            subtotalGbp: Number(o.subtotal_gbp ?? 0),
            discountTotalGbp: Number(o.discount_total_gbp ?? 0),
            shippingTotalGbp: Number(o.shipping_total_gbp ?? 0),
            vatTotalGbp: Number(o.vat_total_gbp ?? 0),
            totalGbp: Number(o.total_gbp ?? 0),
            refundedTotalGbp: ((o.order_refunds as any[]) ?? [])
              .filter((r) => r.status === 'succeeded')
              .reduce((s, r) => s + Number(r.amount_gbp ?? 0), 0),
            items: ((o.order_items as any[]) ?? []).map((i) => ({
              qtyOrdered: Number(i.qty_ordered ?? 0),
              unitCostGbp: i.unit_cost_gbp !== null ? Number(i.unit_cost_gbp) : null,
            })),
          }))
        )
      }
    }
  }

  const metrics = [
    { label: 'Paid Orders', value: isDbReady ? String(summary.orderCount) : '—' },
    { label: 'Gross Sales (inc. VAT)', value: isDbReady ? `£${summary.grossSalesGbp.toFixed(2)}` : '—' },
    { label: 'Confirmed Refunds', value: isDbReady ? `£${summary.refundsIssuedGbp.toFixed(2)}` : '—' },
    { label: 'Discounts Granted', value: isDbReady ? `£${summary.discountsGbp.toFixed(2)}` : '—' },
    { label: 'VAT Collected', value: isDbReady ? `£${summary.vatCollectedGbp.toFixed(2)}` : '—' },
    { label: 'Net Revenue (ex. VAT)', value: isDbReady ? `£${summary.netRevenueExVatGbp.toFixed(2)}` : '—' },
    ...(canReadCost
      ? [
          { label: 'Known COGS', value: isDbReady ? `£${summary.knownCogsGbp.toFixed(2)}` : '—' },
          {
            label: 'Actual Gross Margin',
            value: isDbReady
              ? `£${summary.grossMarginGbp.toFixed(2)}${summary.grossMarginPercent !== null ? ` (${summary.grossMarginPercent}%)` : ''}`
              : '—',
          },
        ]
      : []),
  ]

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <TrendingUp size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Sales & Margin Reconciliation</h1>
          <p className="text-xs text-av-graphite">
            Reconciled directly from paid orders, confirmed refunds, VAT snapshots, and variant COGS
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div key={m.label} className="p-4 rounded-lg bg-av-panel border border-pb-border">
            <div className="text-xs text-av-graphite">{m.label}</div>
            <div className="text-xl text-av-ivory mt-1 font-light">{m.value}</div>
          </div>
        ))}
      </div>

      {isDbReady && summary.itemsMissingCostCount > 0 && canReadCost && (
        <div className="p-3 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
          Note: {summary.itemsMissingCostCount} sold unit(s) have no recorded purchase cost (`unit_cost_gbp`); COGS & margin reflect known costs only.
        </div>
      )}
    </div>
  )
}
