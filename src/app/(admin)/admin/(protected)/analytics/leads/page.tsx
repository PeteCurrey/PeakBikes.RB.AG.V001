import React from 'react'
import { UserPlus } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function LeadAnalyticsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  let totalLeads = 0
  let wonLeads = 0
  let lostLeads = 0
  let quoteTotalGbp = 0
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [lRes, qRes] = await Promise.all([
        db.from('leads').select('status, estimated_value_gbp').limit(500),
        db.from('customer_quotes').select('status, total_gbp').limit(500),
      ])
      if (!lRes.error) {
        isDbReady = true
        const leads = lRes.data ?? []
        totalLeads = leads.length
        wonLeads = leads.filter((l: any) => l.status === 'won').length
        lostLeads = leads.filter((l: any) => l.status === 'lost').length
        quoteTotalGbp = (qRes.data ?? []).reduce((s: number, q: any) => s + Number(q.total_gbp ?? 0), 0)
      }
    }
  }

  const conversionRate = totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 1000) / 10 : 0

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <UserPlus size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Lead & Quotation Intelligence</h1>
          <p className="text-xs text-av-graphite">
            Enquiry volumes, lead conversion, lost opportunities, and quotation pipeline value
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Total Leads</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">{isDbReady ? totalLeads : '—'}</div>
        </div>
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Won / Converted</div>
          <div className="text-2xl text-pb-success mt-1 font-light">
            {isDbReady ? `${wonLeads} (${conversionRate}%)` : '—'}
          </div>
        </div>
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Lost Opportunities</div>
          <div className="text-2xl text-rose-300 mt-1 font-light">{isDbReady ? lostLeads : '—'}</div>
        </div>
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Quoted Value</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">
            {isDbReady ? `£${quoteTotalGbp.toFixed(2)}` : '—'}
          </div>
        </div>
      </div>
    </div>
  )
}
