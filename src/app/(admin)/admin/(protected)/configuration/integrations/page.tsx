import React from 'react'
import { Plug, Webhook, CheckCircle2, AlertTriangle } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { checkRequiredEnvVars } from '@/lib/admin/integrations'

export const dynamic = 'force-dynamic'

export default async function AdminIntegrationsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'settings:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>settings:read</code>
      </div>
    )
  }

  let integrations: any[] = []
  let webhooks: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [iRes, wRes] = await Promise.all([
        db.from('integrations').select('*').order('category').order('name'),
        db.from('webhook_events').select('*').order('created_at', { ascending: false }).limit(30),
      ])
      if (!iRes.error) {
        isDbReady = true
        integrations = (iRes.data ?? []).map((row: any) => {
          const env = checkRequiredEnvVars(row.required_env_vars ?? [])
          return { ...row, envConfigured: env.configured, missingEnvVars: env.missing }
        })
        webhooks = wRes.data ?? []
      }
    }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Plug size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Integrations & Webhooks</h1>
          <p className="text-xs text-av-graphite">
            Payments, Communications, Google, Shipping, Product Feeds, Marketing & Webhook Reliability
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        <div className="px-4 py-3 border-b border-pb-border text-sm text-av-ivory">
          Platform Integrations Registry (Secrets never exposed to browser)
        </div>
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210012_security_definer_hardening_integrations.sql</code>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
                <tr>
                  <th className="px-4 py-2.5">Integration</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Missing Env Vars</th>
                  <th className="px-4 py-2.5">Last Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pb-border/60">
                {integrations.map((int) => (
                  <tr key={int.id} className="hover:bg-av-raised/40">
                    <td className="px-4 py-2.5 text-av-ivory">{int.name}</td>
                    <td className="px-4 py-2.5 capitalize text-av-mist">
                      {String(int.category).replace('_', ' ')}
                    </td>
                    <td className="px-4 py-2.5">
                      {int.envConfigured ? (
                        <span className="inline-flex items-center gap-1 text-pb-success">
                          <CheckCircle2 size={12} /> Connected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <AlertTriangle size={12} /> Awaiting Credentials
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-av-graphite">
                      {int.missingEnvVars.length ? int.missingEnvVars.join(', ') : 'None'}
                    </td>
                    <td className="px-4 py-2.5 text-av-graphite">
                      {int.last_synced_at ? new Date(int.last_synced_at).toLocaleString('en-GB') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        <div className="px-4 py-3 border-b border-pb-border flex items-center gap-2 text-sm text-av-ivory">
          <Webhook size={15} className="text-av-accent" />
          <span>Recent Webhook Events ({webhooks.length})</span>
        </div>
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">Awaiting Supabase migration 0012.</div>
        ) : webhooks.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No webhook events logged yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Provider</th>
                <th className="px-4 py-2.5">Event ID</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Signature</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {webhooks.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-2.5 capitalize text-av-ivory">{w.provider}</td>
                  <td className="px-4 py-2.5 font-mono text-av-graphite">{w.event_id}</td>
                  <td className="px-4 py-2.5 text-av-mist">{w.event_type}</td>
                  <td className="px-4 py-2.5 text-av-mist">
                    {w.signature_verified ? 'Verified' : 'Unverified'}
                  </td>
                  <td className="px-4 py-2.5 capitalize text-av-accent">{w.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
