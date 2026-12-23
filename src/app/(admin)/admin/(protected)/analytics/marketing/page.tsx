import React from 'react'
import { Megaphone } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function MarketingAnalyticsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  let redemptionsCount = 0
  let totalDiscountCost = 0
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('discount_redemptions')
        .select('discount_amount_gbp, status')
        .eq('status', 'redeemed')
        .limit(500)
      if (!error) {
        isDbReady = true
        redemptionsCount = (data ?? []).length
        totalDiscountCost = (data ?? []).reduce(
          (s: number, r: any) => s + Number(r.discount_amount_gbp ?? 0),
          0
        )
      }
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
          <Megaphone size={18} />
        </div>
        <div>
          <h1 className="text-xl text-ink tracking-tight">Marketing & Promotion Attribution</h1>
          <p className="text-xs text-muted">
            Confirmed promotion redemptions and discount cost (strictly reconciled to paid orders)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg bg-surface border border-line">
          <div className="text-xs text-muted">Confirmed Discount Redemptions</div>
          <div className="text-2xl text-ink mt-1 font-normal">{isDbReady ? redemptionsCount : '—'}</div>
        </div>
        <div className="p-4 rounded-lg bg-surface border border-line">
          <div className="text-xs text-muted">Confirmed Discount Cost</div>
          <div className="text-2xl text-ink mt-1 font-normal">
            {isDbReady ? `£${totalDiscountCost.toFixed(2)}` : '—'}
          </div>
        </div>
      </div>
    </div>
  )
}
