import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { CmsPagesEditor } from '@/components/admin/CmsPagesEditor'

export const dynamic = 'force-dynamic'

export default async function AdminCmsPagesPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'cms:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>cms:read</code>
      </div>
    )
  }

  const canWrite = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'cms:write')
  let pages: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('cms_pages')
        .select('*, cms_page_revisions(id, revision_number, title, content_json, created_at)')
        .order('updated_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        pages = data ?? []
      }
    }
  }

  return <CmsPagesEditor initialPages={pages} canWrite={canWrite} isDbReady={isDbReady} />
}
