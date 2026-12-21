import React from 'react'
import { Home } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminHomepagePage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'cms:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>cms:read</code>
      </div>
    )
  }

  let sections: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('cms_pages')
        .select('*')
        .eq('page_type', 'homepage_section')
        .order('updated_at', { ascending: false })
      if (!error) {
        isDbReady = true
        sections = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Home size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Homepage Management</h1>
          <p className="text-xs text-av-graphite">
            Manage homepage banners, featured categories, featured brands, promotional lockups, and featured products
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border p-5 text-xs text-av-mist">
        {!isDbReady
          ? 'Awaiting Supabase migration 202612210008_cms_seo_redirects.sql.'
          : `${sections.length} homepage section(s) configured.`}
      </div>
    </div>
  )
}
