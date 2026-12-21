import React from 'react'
import { Award } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminBrandsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'products:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>products:read</code>
      </div>
    )
  }

  let brands: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('brands')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true })
      if (!error) {
        isDbReady = true
        brands = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Award size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Brands & Ordering</h1>
          <p className="text-xs text-av-graphite">
            Manage specialist cycling brands and storefront brand bar ordering
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase schema migration (<code className="text-av-ivory">brands</code> table).
          </div>
        ) : brands.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No brands created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Brand</th>
                <th className="px-4 py-2.5">Slug</th>
                <th className="px-4 py-2.5">Sort Order</th>
                <th className="px-4 py-2.5">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {brands.map((b) => (
                <tr key={b.id} className="hover:bg-av-raised/40">
                  <td className="px-4 py-2.5 text-av-ivory">{b.name}</td>
                  <td className="px-4 py-2.5 font-mono text-av-graphite">/{b.slug}</td>
                  <td className="px-4 py-2.5 text-av-mist">{b.sort_order ?? 0}</td>
                  <td className="px-4 py-2.5 text-pb-success">{b.is_active ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
