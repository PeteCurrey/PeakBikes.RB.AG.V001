import React from 'react'
import { Award } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { AdminBrandsManager } from '@/components/admin/AdminBrandsManager'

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
  let seoRows: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [bRes, sRes] = await Promise.all([
        db.from('brands').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
        db.from('seo_metadata').select('entity_id, meta_title, meta_description').eq('entity_type', 'brand'),
      ])
      if (!bRes.error) {
        isDbReady = true
        brands = bRes.data ?? []
        seoRows = sRes.data ?? []
      }
    }
  }

  const canWrite = Boolean(ctx.profile && hasPermission(ctx.profile.permissions, 'categories:write'))

  return (
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Award size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Brands &amp; Editorial CMS</h1>
          <p className="text-xs text-av-graphite">
            Manage specialist cycling brands, editorial content, FAQs, publication status, and SEO indexing eligibility
          </p>
        </div>
      </div>

      {!isDbReady ? (
        <div className="p-5 rounded-lg bg-av-panel border border-pb-border text-xs text-av-mist">
          Awaiting Supabase schema migration (<code className="text-av-ivory">brands</code> table).
        </div>
      ) : (
        <AdminBrandsManager initialBrands={brands} initialSeo={seoRows} canWrite={canWrite} />
      )}
    </div>
  )
}
