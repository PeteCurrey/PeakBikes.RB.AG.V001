import React from 'react'
import { Globe } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminWebsiteOverviewPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'cms:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>cms:read</code>
      </div>
    )
  }

  let pages: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('cms_pages')
        .select('id, slug, page_type, title, status, updated_at, cms_page_revisions(id)')
        .order('updated_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        pages = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Globe size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Website CMS & Content</h1>
          <p className="text-xs text-av-graphite">
            Draft/publish pages, landing pages, blog/guides, homepage sections, and revision history
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210008_cms_seo_redirects.sql</code>.
          </div>
        ) : pages.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No CMS pages created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Slug</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Revisions</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {pages.map((p) => (
                <tr key={p.id} className="hover:bg-av-raised/40">
                  <td className="px-4 py-2.5 text-av-ivory">{p.title}</td>
                  <td className="px-4 py-2.5 font-mono text-av-graphite">/{p.slug}</td>
                  <td className="px-4 py-2.5 capitalize text-av-mist">{p.page_type}</td>
                  <td className="px-4 py-2.5 text-av-mist">{p.cms_page_revisions?.length ?? 0}</td>
                  <td className="px-4 py-2.5 capitalize text-av-accent">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
