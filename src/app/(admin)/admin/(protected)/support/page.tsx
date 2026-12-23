import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { SupportManager } from '@/components/admin/SupportManager'

export const dynamic = 'force-dynamic'

export default async function AdminSupportPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'leads:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>leads:read</code>
      </div>
    )
  }

  const canWrite = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'leads:write')
  let tickets: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('support_tickets')
        .select('*, customers ( email ), orders ( order_number )')
        .order('updated_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        tickets = data ?? []
      }
    }
  }

  return <SupportManager initialTickets={tickets} canWrite={canWrite} isDbReady={isDbReady} />
}
