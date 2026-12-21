import React from 'react'
import { PieChart } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function CustomerAnalyticsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  let totalCustomers = 0
  let repeatCustomers = 0
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db.from('customers').select('id, orders(id)').limit(500)
      if (!error) {
        isDbReady = true
        totalCustomers = (data ?? []).length
        repeatCustomers = (data ?? []).filter((c: any) => (c.orders?.length ?? 0) > 1).length
      }
    }
  }

  const repeatRate = totalCustomers > 0 ? Math.round((repeatCustomers / totalCustomers) * 1000) / 10 : 0

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <PieChart size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Customer & Retention Intelligence</h1>
          <p className="text-xs text-av-graphite">
            Customer lifetime revenue, repeat purchase rate, segments, and acquisition sources
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Total Customers</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">{isDbReady ? totalCustomers : '—'}</div>
        </div>
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Repeat Customers</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">{isDbReady ? repeatCustomers : '—'}</div>
        </div>
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Repeat Purchase Rate</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">{isDbReady ? `${repeatRate}%` : '—'}</div>
        </div>
      </div>
    </div>
  )
}
