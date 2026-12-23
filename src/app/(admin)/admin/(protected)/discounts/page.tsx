import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { DiscountsManager } from '@/components/admin/DiscountsManager'

export const dynamic = 'force-dynamic'

export default async function AdminDiscountsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'marketing:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>marketing:read</code>
      </div>
    )
  }

  const canWrite = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'marketing:write')
  let discounts: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('discounts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        discounts = data ?? []
      }
    }
  }

  return <DiscountsManager initialDiscounts={discounts} canWrite={canWrite} isDbReady={isDbReady} />
}
