import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { SuppliersManager } from '@/components/admin/SuppliersManager'

export const dynamic = 'force-dynamic'

export default async function AdminSuppliersPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'suppliers:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>suppliers:read</code>
      </div>
    )
  }

  const canWrite = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'suppliers:write')
  let suppliers: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('suppliers')
        .select('*, supplier_products(id)')
        .order('name', { ascending: true })
      if (!error) {
        isDbReady = true
        suppliers = data ?? []
      }
    }
  }

  return <SuppliersManager initialSuppliers={suppliers} canWrite={canWrite} isDbReady={isDbReady} />
}
