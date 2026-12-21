import React from 'react'
import { BarChart3 } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function ProductIntelligencePage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  let items: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('order_items')
        .select('sku, product_name, qty_ordered, line_total_gbp')
        .limit(500)
      if (!error) {
        isDbReady = true
        const agg = new Map<string, { sku: string; name: string; units: number; revenue: number }>()
        for (const row of data ?? []) {
          const prev = agg.get(row.sku) ?? { sku: row.sku, name: row.product_name, units: 0, revenue: 0 }
          prev.units += Number(row.qty_ordered ?? 0)
          prev.revenue += Number(row.line_total_gbp ?? 0)
          agg.set(row.sku, prev)
        }
        items = Array.from(agg.values()).sort((a, b) => b.revenue - a.revenue)
      }
    }
  }

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <BarChart3 size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Product Performance & Profitability</h1>
          <p className="text-xs text-av-graphite">
            Best sellers, slow movers, enquiry-to-sale conversion, and low-stock high-demand alerts
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">Awaiting Supabase migrations.</div>
        ) : items.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No completed order lines recorded yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5 text-right">Units Sold</th>
                <th className="px-4 py-2.5 text-right">Gross Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {items.map((it) => (
                <tr key={it.sku}>
                  <td className="px-4 py-2.5 font-mono text-av-ivory">{it.sku}</td>
                  <td className="px-4 py-2.5 text-av-mist">{it.name}</td>
                  <td className="px-4 py-2.5 text-right text-av-mist">{it.units}</td>
                  <td className="px-4 py-2.5 text-right text-av-ivory">£{it.revenue.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
