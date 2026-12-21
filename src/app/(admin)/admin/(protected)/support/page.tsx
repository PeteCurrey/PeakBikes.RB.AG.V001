import React from 'react'
import { LifeBuoy } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminSupportPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'leads:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>leads:read</code>
      </div>
    )
  }

  let tickets: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('support_tickets')
        .select('*, customers ( email ), orders ( order_number )')
        .order('updated_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        tickets = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <LifeBuoy size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Customer Support Tickets</h1>
          <p className="text-xs text-av-graphite">
            Connected to customer profiles and orders via /api/admin/support
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210006_atomic_orders_shipping_crm.sql</code>.
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No support tickets logged yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Ticket #</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Subject</th>
                <th className="px-4 py-2.5">Priority</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-av-raised/40">
                  <td className="px-4 py-2.5 font-mono text-av-ivory">{t.ticket_number}</td>
                  <td className="px-4 py-2.5 text-av-mist">{t.customers?.email}</td>
                  <td className="px-4 py-2.5 text-av-ivory">{t.subject}</td>
                  <td className="px-4 py-2.5 capitalize text-av-mist">{t.priority}</td>
                  <td className="px-4 py-2.5 capitalize text-av-accent">{t.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
