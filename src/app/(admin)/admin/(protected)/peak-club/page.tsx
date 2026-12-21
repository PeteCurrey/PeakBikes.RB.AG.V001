import React from 'react'
import { Award } from 'lucide-react'
import { requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { PeakClubBenefitsManager } from '@/components/admin/PeakClubBenefitsManager'

export const dynamic = 'force-dynamic'

export default async function AdminPeakClubPage() {
  await requireAdminSession('customers:read')
  const db = createSupabaseServiceClient()

  let freeMembers = 0
  let subs: any[] = []
  if (db) {
    const [custRes, subsRes] = await Promise.all([
      db
        .from('customers')
        .select('id', { count: 'exact', head: true })
        .not('auth_user_id', 'is', null),
      db
        .from('customer_subscriptions')
        .select(
          `
          id, status, billing_interval, gross_amount_gbp, vat_amount_gbp, net_amount_gbp,
          cancel_at_period_end, current_period_end, created_at,
          customers ( email, first_name, last_name ),
          membership_plans ( name )
        `
        )
        .order('created_at', { ascending: false })
        .limit(100),
    ])
    freeMembers = custRes.count ?? 0
    subs = subsRes.data ?? []
  }

  const activeMonthly = subs.filter((s) => s.status === 'active' && s.billing_interval === 'month')
  const activeAnnual = subs.filter((s) => s.status === 'active' && s.billing_interval === 'year')
  const pastDue = subs.filter((s) => s.status === 'past_due')
  const scheduledCancel = subs.filter((s) => s.status === 'active' && s.cancel_at_period_end)

  const mrrGross =
    Math.round(
      (activeMonthly.reduce((sum, s) => sum + Number(s.gross_amount_gbp || 0), 0) +
        activeAnnual.reduce((sum, s) => sum + Number(s.gross_amount_gbp || 0) / 12, 0)) *
        100
    ) / 100
  const arrGross = Math.round(mrrGross * 12 * 100) / 100

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Award size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">
            Peak Club Subscriptions &amp; Entitlements
          </h1>
          <p className="text-xs text-av-graphite">
            Peak Club Free vs Peak Club Plus subscriptions, MRR/ARR (annual normalised /12), and lifecycle status
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Peak Club Free Customers</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">{freeMembers}</div>
        </div>
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Active Plus (Monthly / Annual)</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">
            {activeMonthly.length} / {activeAnnual.length}
          </div>
        </div>
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Gross MRR / ARR (inc. VAT)</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">
            £{mrrGross.toFixed(2)} / £{arrGross.toFixed(2)}
          </div>
        </div>
        <div className="p-4 rounded-lg bg-av-panel border border-pb-border">
          <div className="text-xs text-av-graphite">Past Due / Scheduled Cancel</div>
          <div className="text-2xl text-av-ivory mt-1 font-light">
            {pastDue.length} / {scheduledCancel.length}
          </div>
        </div>
      </div>

      <div className="p-5 rounded-lg bg-av-panel border border-pb-border space-y-3">
        <h2 className="text-xs uppercase tracking-[0.14em] text-av-accent">
          Customer Subscriptions
        </h2>
        {subs.length === 0 ? (
          <p className="text-xs text-av-mist">No Peak Club Plus subscriptions recorded in staging.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-pb-border text-av-graphite">
                  <th className="py-2">Customer</th>
                  <th className="py-2">Plan</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Gross / Net</th>
                  <th className="py-2">Period End</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pb-border/50 text-av-mist">
                {subs.map((s) => {
                  const cust = Array.isArray(s.customers) ? s.customers[0] : s.customers
                  const plan = Array.isArray(s.membership_plans)
                    ? s.membership_plans[0]
                    : s.membership_plans
                  return (
                    <tr key={s.id}>
                      <td className="py-2 text-av-ivory">{cust?.email ?? '—'}</td>
                      <td className="py-2">{plan?.name ?? s.billing_interval}</td>
                      <td className="py-2 uppercase">
                        {s.status}
                        {s.cancel_at_period_end ? ' (ending)' : ''}
                      </td>
                      <td className="py-2">
                        £{Number(s.gross_amount_gbp).toFixed(2)} / £{Number(s.net_amount_gbp).toFixed(2)}
                      </td>
                      <td className="py-2">
                        {s.current_period_end
                          ? new Date(s.current_period_end).toLocaleDateString('en-GB')
                          : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PeakClubBenefitsManager />
    </div>
  )
}
