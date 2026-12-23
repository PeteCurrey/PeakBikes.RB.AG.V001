import React from 'react'
import { PieChart } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { getAdminRetentionOverview } from '@/lib/customer/peak-club'

export const dynamic = 'force-dynamic'

export default async function CustomerAnalyticsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  const overview = isConfigured ? await getAdminRetentionOverview() : null

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
          <PieChart size={18} />
        </div>
        <div>
          <h1 className="text-xl text-ink tracking-tight">
            Peak Club Free &amp; Customer Retention Intelligence
          </h1>
          <p className="text-xs text-muted">
            Measured garage adoption, repeat purchase rate, cohort retention, and lifecycle events
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-surface border border-line">
          <div className="text-xs text-muted">Total Customers / Peak Club Free</div>
          <div className="text-2xl text-ink mt-1 font-normal">
            {overview ? `${overview.totalCustomers} / ${overview.peakClubFreeMembers}` : '—'}
          </div>
          <div className="text-xs text-body mt-1">Measured CRM vs linked accounts</div>
        </div>
        <div className="p-4 rounded-lg bg-surface border border-line">
          <div className="text-xs text-muted">Garage Adoption (≥1 Bike)</div>
          <div className="text-2xl text-ink mt-1 font-normal">
            {overview ? overview.customersWithBike : '—'}
          </div>
          <div className="text-xs text-body mt-1">
            {overview ? `${overview.totalBikes} bikes · avg ${overview.avgBikesPerGarageCustomer}/customer` : '—'}
          </div>
        </div>
        <div className="p-4 rounded-lg bg-surface border border-line">
          <div className="text-xs text-muted">Monthly Active Customers (30d)</div>
          <div className="text-2xl text-ink mt-1 font-normal">
            {overview ? overview.monthlyActiveCustomers30d : '—'}
          </div>
          <div className="text-xs text-body mt-1">
            {overview ? `Support engaged: ${overview.supportEngagedCustomers}` : '—'}
          </div>
        </div>
        <div className="p-4 rounded-lg bg-surface border border-line">
          <div className="text-xs text-muted">Repeat Purchase &amp; Completion</div>
          <div className="text-2xl text-ink mt-1 font-normal">
            {overview ? `${overview.repeatPurchaseRatePct}%` : '—'}
          </div>
          <div className="text-xs text-body mt-1">
            {overview ? `Serial completion: ${overview.ownershipCompletionPct}%` : '—'}
          </div>
        </div>
      </div>

      {overview && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-lg bg-surface border border-line space-y-3">
            <h2 className="text-xs uppercase tracking-[0.14em] text-brand">
              Monthly Registration Cohorts
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2">Cohort</th>
                  <th className="py-2">Customers</th>
                  <th className="py-2">With Bikes</th>
                  <th className="py-2">Repeat Buyers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-body">
                {overview.cohorts.map((c) => (
                  <tr key={c.month}>
                    <td className="py-2 text-ink">{c.month}</td>
                    <td className="py-2">{c.customers}</td>
                    <td className="py-2">{c.withBikes}</td>
                    <td className="py-2">{c.repeatBuyers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-5 rounded-lg bg-surface border border-line space-y-3">
            <h2 className="text-xs uppercase tracking-[0.14em] text-brand">
              Recent Retention Lifecycle Events
            </h2>
            {overview.recentEvents.length === 0 ? (
              <p className="text-xs text-muted">No retention events recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {overview.recentEvents.map((e: any) => (
                  <div key={e.id} className="text-xs border-b border-line pb-2 flex justify-between gap-3">
                    <span className="text-ink">{e.action.replace('retention.', '')}</span>
                    <span className="text-muted">
                      {new Date(e.created_at).toLocaleString('en-GB')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
