import React from 'react'
import { Menu } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminNavigationPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'cms:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>cms:read</code>
      </div>
    )
  }

  let menus: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db.from('navigation_menus').select('*')
      if (!error) {
        isDbReady = true
        menus = data ?? []
      }
    }
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Menu size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Navigation Management</h1>
          <p className="text-xs text-av-graphite">
            Manage header and footer navigation menus via /api/admin/navigation
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border p-5 text-xs text-av-mist">
        {!isDbReady
          ? 'Awaiting Supabase migration 202612210008_cms_seo_redirects.sql.'
          : `${menus.length} menu configuration(s) stored in navigation_menus (header & footer).`}
      </div>
    </div>
  )
}
