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
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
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
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
          <FolderTree size={18} />
        </div>
        <div>
          <h1 className="text-xl text-ink tracking-tight">Categories & Merchandising Order</h1>
          <p className="text-xs text-muted">
            Hierarchical product categories and storefront display ordering
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase schema migration (<code className="text-ink">categories</code> table).
          </div>
        ) : categories.length === 0 ? (
          <div className="p-5 text-xs text-muted">No categories created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
              <tr>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Slug</th>
                <th className="px-4 py-2.5">Parent</th>
                <th className="px-4 py-2.5">Sort Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-sunken/40">
                  <td className="px-4 py-2.5 text-ink">{c.name}</td>
                  <td className="px-4 py-2.5 font-mono text-muted">/{c.slug}</td>
                  <td className="px-4 py-2.5 text-body">{categories.find((other) => other.id === c.parent_id)?.name ?? c.parent_slug ?? '—'}</td>
                  <td className="px-4 py-2.5 text-body">{c.sort_order ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
