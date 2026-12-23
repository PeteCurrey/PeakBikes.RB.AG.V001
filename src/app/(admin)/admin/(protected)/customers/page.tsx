import React from 'react'
import { Users } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminCustomersPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'customers:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>customers:read</code>
      </div>
    )
  }

  let customers: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('customers')
        .select('*, orders(id, total_gbp), inquiries(id)')
        .order('updated_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        customers = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
          <Users size={18} />
        </div>
        <div>
          <h1 className="text-xl text-ink tracking-tight">Customers & CRM</h1>
          <p className="text-xs text-muted">
            Unified customer profiles linking enquiries, quotes, orders, consent, and support history
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase migration <code className="text-ink">202612210006_atomic_orders_shipping_crm.sql</code>.
          </div>
        ) : customers.length === 0 ? (
          <div className="p-5 text-xs text-muted">No customer records yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
              <tr>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Consent</th>
                <th className="px-4 py-2.5 text-right">Enquiries</th>
                <th className="px-4 py-2.5 text-right">Orders</th>
                <th className="px-4 py-2.5 text-right">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {customers.map((c) => {
                const orders = (c.orders as any[]) ?? []
                const spend = orders.reduce((s, o) => s + Number(o.total_gbp ?? 0), 0)
                return (
                  <tr key={c.id} className="hover:bg-sunken/40">
                    <td className="px-4 py-2.5">
                      <div className="text-ink">
                        {[c.first_name, c.last_name].filter(Boolean).join(' ') || c.email}
                      </div>
                      <div className="text-muted">{c.email}</div>
                    </td>
                    <td className="px-4 py-2.5 text-body">
                      {c.marketing_opt_in ? 'Opted In' : 'Transactional Only'}
                    </td>
                    <td className="px-4 py-2.5 text-right text-body">{c.inquiries?.length ?? 0}</td>
                    <td className="px-4 py-2.5 text-right text-body">{orders.length}</td>
                    <td className="px-4 py-2.5 text-right text-ink">£{spend.toFixed(2)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
