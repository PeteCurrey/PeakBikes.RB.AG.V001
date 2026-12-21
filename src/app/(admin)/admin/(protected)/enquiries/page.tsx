import React from 'react'
import { Inbox } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminEnquiriesPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'leads:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>leads:read</code>
      </div>
    )
  }

  let leads: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('inquiries')
        .select('*, customers(id, email)')
        .order('created_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        leads = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Inbox size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Enquiries & Leads</h1>
          <p className="text-xs text-av-graphite">
            Website enquiries automatically deduplicated and linked to CRM customer profiles
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210006_atomic_orders_shipping_crm.sql</code>.
          </div>
        ) : leads.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No enquiries or leads recorded yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Contact</th>
                <th className="px-4 py-2.5">Subject</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-av-raised/40">
                  <td className="px-4 py-2.5">
                    <div className="text-av-ivory">{l.name}</div>
                    <div className="text-av-graphite">{l.email}</div>
                  </td>
                  <td className="px-4 py-2.5 text-av-mist">{l.subject ?? 'Website Inquiry'}</td>
                  <td className="px-4 py-2.5 text-av-graphite">{l.source ?? 'contact_form'}</td>
                  <td className="px-4 py-2.5 capitalize text-av-accent">{l.status ?? 'new'}</td>
                  <td className="px-4 py-2.5 text-av-graphite">
                    {new Date(l.created_at).toLocaleDateString('en-GB')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
