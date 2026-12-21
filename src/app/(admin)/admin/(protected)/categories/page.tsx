import React from 'react'
import { FolderTree } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminCategoriesPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'products:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>products:read</code>
      </div>
    )
  }

  let categories: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true })
      if (!error) {
        isDbReady = true
        categories = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <FolderTree size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Categories & Merchandising Order</h1>
          <p className="text-xs text-av-graphite">
            Hierarchical product categories and storefront display ordering
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase schema migration (<code className="text-av-ivory">categories</code> table).
          </div>
        ) : categories.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No categories created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Slug</th>
                <th className="px-4 py-2.5">Parent</th>
                <th className="px-4 py-2.5">Sort Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-av-raised/40">
                  <td className="px-4 py-2.5 text-av-ivory">{c.name}</td>
                  <td className="px-4 py-2.5 font-mono text-av-graphite">/{c.slug}</td>
                  <td className="px-4 py-2.5 text-av-mist">{c.parent_slug ?? '—'}</td>
                  <td className="px-4 py-2.5 text-av-mist">{c.sort_order ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
