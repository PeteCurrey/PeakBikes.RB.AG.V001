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
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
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
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
          <Globe size={18} />
        </div>
        <div>
          <h1 className="text-xl text-ink tracking-tight">Website CMS & Content</h1>
          <p className="text-xs text-muted">
            Draft/publish pages, landing pages, blog/guides, homepage sections, and revision history
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase migration <code className="text-ink">202612210008_cms_seo_redirects.sql</code>.
          </div>
        ) : pages.length === 0 ? (
          <div className="p-5 text-xs text-muted">No CMS pages created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
              <tr>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Slug</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Revisions</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pages.map((p) => (
                <tr key={p.id} className="hover:bg-sunken/40">
                  <td className="px-4 py-2.5 text-ink">{p.title}</td>
                  <td className="px-4 py-2.5 font-mono text-muted">/{p.slug}</td>
                  <td className="px-4 py-2.5 capitalize text-body">{p.page_type}</td>
                  <td className="px-4 py-2.5 text-body">{p.cms_page_revisions?.length ?? 0}</td>
                  <td className="px-4 py-2.5 capitalize text-brand">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
