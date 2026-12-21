import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { LeadsManager } from '@/components/admin/LeadsManager'

export const dynamic = 'force-dynamic'

export default async function AdminLeadsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'leads:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>leads:read</code>
      </div>
    )
  }

  const canWrite = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'leads:write')
  let leads: any[] = []
  let staffUsers: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [lRes, uRes] = await Promise.all([
        db
          .from('leads')
          .select('*, customers ( id, email, first_name, last_name )')
          .order('updated_at', { ascending: false })
          .limit(100),
        db.from('admin_users').select('id, full_name, email').eq('is_active', true),
      ])
      if (!lRes.error) {
        isDbReady = true
        leads = lRes.data ?? []
        staffUsers = uRes.data ?? []
      }
    }
  }

  return (
    <LeadsManager
      initialLeads={leads}
      staffUsers={staffUsers}
      canWrite={canWrite}
      isDbReady={isDbReady}
    />
  )
}
