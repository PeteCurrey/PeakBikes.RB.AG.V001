import React from 'react'
import { ScrollText, Lock } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AuditLogsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'audit:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — You do not have permission (<code className="text-rose-700">audit:read</code>) to view audit logs.
      </div>
    )
  }

  let logs: any[] = []
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data } = await db
        .from('audit_logs')
        .select('id, actor_email, action, entity_type, entity_id, before_data, after_data, created_at')
        .order('created_at', { ascending: false })
        .limit(100)
      logs = data ?? []
    }
  }

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-ink tracking-tight">Audit Logs</h1>
          <p className="text-xs text-muted mt-0.5">
            Append-only administrative audit trail (immutable at database trigger level)
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface border border-line text-xs text-body w-fit">
          <Lock size={12} className="text-success" />
          <span>Read-Only · Immutable</span>
        </span>
      </div>

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center gap-2 text-sm text-ink">
          <ScrollText size={15} className="text-brand" />
          <span>Recent Events</span>
        </div>

        {!isConfigured ? (
          <div className="p-4 text-xs text-body">
            Awaiting Supabase configuration. Once <code className="text-ink">202612210001_admin_rbac_mfa_audit.sql</code> is applied, all admin mutations will appear here automatically.
          </div>
        ) : logs.length === 0 ? (
          <div className="p-4 text-xs text-muted">No audit events recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Entity</th>
                  <th className="px-4 py-2.5">After / Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-sunken/40 align-top">
                    <td className="px-4 py-2.5 text-muted whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('en-GB')}
                    </td>
                    <td className="px-4 py-2.5 text-ink">{log.actor_email}</td>
                    <td className="px-4 py-2.5 font-mono text-brand">{log.action}</td>
                    <td className="px-4 py-2.5 text-body">
                      {log.entity_type}
                      {log.entity_id ? ` #${String(log.entity_id).slice(0, 8)}` : ''}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted max-w-xs truncate">
                      {log.after_data ? JSON.stringify(log.after_data) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
