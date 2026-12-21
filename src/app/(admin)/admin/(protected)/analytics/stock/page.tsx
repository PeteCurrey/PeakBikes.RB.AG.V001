import React from 'react'
import { PackageSearch, AlertTriangle } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { calculateSuggestedReorderQty } from '@/lib/admin/inventory'

export const dynamic = 'force-dynamic'

export default async function StockIntelligencePage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  let lowStockRows: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('inventory_levels')
        .select(
          `
          id, available_to_sell, incoming, reorder_point, reorder_quantity, updated_at,
          product_variants ( sku, title, products ( name ) )
        `
        )
        .limit(200)

      if (!error) {
        isDbReady = true
        lowStockRows = (data ?? [])
          .map((r: any) => ({
            ...r,
            suggestedQty: calculateSuggestedReorderQty({
              available: r.available_to_sell ?? 0,
              incoming: r.incoming ?? 0,
              reorderPoint: r.reorder_point ?? 2,
              reorderQuantity: r.reorder_quantity ?? 5,
            }),
          }))
          .filter((r: any) => r.suggestedQty > 0)
      }
    }
  }

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <PackageSearch size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Stock Intelligence</h1>
          <p className="text-xs text-av-graphite">
            Reorder alerts, suggested reorder quantities, ageing stock, and estimated demand forecasts
          </p>
        </div>
      </div>

      <div className="p-4 rounded-lg bg-av-panel border border-pb-border flex items-start gap-3 text-xs text-av-mist">
        <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-av-ivory">Forecasting & Sales History Note:</strong> Demand
          forecasts are clearly labelled estimates derived from 30-day trailing order velocity and
          supplier lead times. Live velocity estimates activate once Phase 4 (Orders) records
          completed sales.
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        <div className="px-4 py-3 border-b border-pb-border text-sm text-av-ivory">
          Low-Stock & Reorder Suggestions
        </div>
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210004_inventory_suppliers_po.sql</code>.
          </div>
        ) : lowStockRows.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">
            No variants currently below reorder threshold.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-4 py-2.5 text-right">Available</th>
                <th className="px-4 py-2.5 text-right">Incoming</th>
                <th className="px-4 py-2.5 text-right">Reorder Point</th>
                <th className="px-4 py-2.5 text-right">Suggested Reorder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {lowStockRows.map((r) => (
                <tr key={r.id} className="hover:bg-av-raised/40">
                  <td className="px-4 py-2.5">
                    <div className="text-av-ivory">{r.product_variants?.products?.name}</div>
                    <div className="font-mono text-av-graphite">{r.product_variants?.sku}</div>
                  </td>
                  <td className="px-4 py-2.5 text-right text-amber-300">{r.available_to_sell}</td>
                  <td className="px-4 py-2.5 text-right text-av-accent">{r.incoming}</td>
                  <td className="px-4 py-2.5 text-right text-av-mist">{r.reorder_point}</td>
                  <td className="px-4 py-2.5 text-right text-pb-success">+{r.suggestedQty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
