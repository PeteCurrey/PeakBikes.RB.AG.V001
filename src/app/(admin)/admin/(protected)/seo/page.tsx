import React from 'react'
import { SearchCheck, ArrowRightLeft, AlertTriangle, Plug } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { detectDuplicateMetadata, evaluateSeoHealth } from '@/lib/admin/cms'

export const dynamic = 'force-dynamic'

export default async function AdminSeoCentrePage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'seo:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>seo:read</code>
      </div>
    )
  }

  let seoRows: any[] = []
  let redirects: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [sRes, rRes] = await Promise.all([
        db.from('seo_metadata').select('*').order('updated_at', { ascending: false }).limit(100),
        db.from('url_redirects').select('*').order('created_at', { ascending: false }).limit(100),
      ])
      if (!sRes.error) {
        isDbReady = true
        seoRows = sRes.data ?? []
        redirects = rRes.data ?? []
      }
    }
  }

  const dupes = detectDuplicateMetadata(
    seoRows.map((r) => ({
      entityType: r.entity_type,
      entityId: r.entity_id,
      metaTitle: r.meta_title,
      metaDescription: r.meta_description,
    }))
  )

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <SearchCheck size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">SEO Centre</h1>
          <p className="text-xs text-av-graphite">
            Local SEO health audits, duplicate/missing metadata detection, JSON-LD, dynamic sitemap, and 301/302 redirects
          </p>
        </div>
      </div>

      {/* External Integrations Readiness (Honest State) */}
      <div className="p-4 rounded-lg bg-av-panel border border-pb-border space-y-2">
        <div className="flex items-center gap-2 text-xs text-av-ivory">
          <Plug size={14} className="text-amber-400" />
          <span>External SEO Integrations (Awaiting Credentials)</span>
        </div>
        <p className="text-xs text-av-graphite">
          Google Search Console, Google Analytics 4, Google Merchant Center, and PageSpeed Insights
          are ready for API credentials. No synthetic rankings, traffic, or Core Web Vitals are shown.
        </p>
      </div>

      {(dupes.duplicateTitles.length > 0 || dupes.duplicateDescriptions.length > 0) && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle size={14} />
          <span>
            Duplicate metadata detected: {dupes.duplicateTitles.length} duplicate title(s),{' '}
            {dupes.duplicateDescriptions.length} duplicate description(s).
          </span>
        </div>
      )}

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        <div className="px-4 py-3 border-b border-pb-border text-sm text-av-ivory">
          Managed SEO Metadata Records (Local Health Checks)
        </div>
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210008_cms_seo_redirects.sql</code>.
          </div>
        ) : seoRows.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No custom SEO overrides saved yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Entity</th>
                <th className="px-4 py-2.5">Meta Title</th>
                <th className="px-4 py-2.5">Robots</th>
                <th className="px-4 py-2.5 text-right">Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {seoRows.map((row) => {
                const health = evaluateSeoHealth({
                  metaTitle: row.meta_title,
                  metaDescription: row.meta_description,
                  canonicalUrl: row.canonical_url,
                })
                return (
                  <tr key={row.id} className="hover:bg-av-raised/40">
                    <td className="px-4 py-2.5 font-mono text-av-ivory">
                      {row.entity_type}:{row.entity_id}
                    </td>
                    <td className="px-4 py-2.5 text-av-mist">{row.meta_title ?? '—'}</td>
                    <td className="px-4 py-2.5 text-av-graphite">
                      {row.robots_index ? 'index' : 'noindex'}, {row.robots_follow ? 'follow' : 'nofollow'}
                    </td>
                    <td className="px-4 py-2.5 text-right text-pb-success">{health.score}%</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        <div className="px-4 py-3 border-b border-pb-border flex items-center gap-2 text-sm text-av-ivory">
          <ArrowRightLeft size={15} className="text-av-accent" />
          <span>Active URL Redirects ({redirects.length}) — Enforced in proxy.ts</span>
        </div>
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210008_cms_seo_redirects.sql</code>.
          </div>
        ) : redirects.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No redirects configured yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Target</th>
                <th className="px-4 py-2.5">Code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {redirects.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono text-av-ivory">{r.source_path}</td>
                  <td className="px-4 py-2.5 font-mono text-av-mist">{r.target_path}</td>
                  <td className="px-4 py-2.5 text-av-accent">{r.status_code}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
