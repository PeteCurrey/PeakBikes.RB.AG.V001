import React from 'react'
import { FileSpreadsheet } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function SavedReportsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  let reports: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('saved_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)
      if (!error) {
        isDbReady = true
        reports = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <FileSpreadsheet size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Saved BI Reports</h1>
          <p className="text-xs text-av-graphite">
            Saved date-range, comparison, and category filter configurations
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210011_discount_lifecycle_automations_reports.sql</code>.
          </div>
        ) : reports.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No saved report configurations yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Report Name</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 text-av-ivory">{r.name}</td>
                  <td className="px-4 py-2.5 capitalize text-av-mist">{r.report_type}</td>
                  <td className="px-4 py-2.5 text-av-graphite">
                    {new Date(r.created_at).toLocaleDateString('en-GB')}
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
