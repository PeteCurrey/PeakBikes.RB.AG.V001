import React from 'react'
import { notFound } from 'next/navigation'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { withStock } from '@/lib/admin/stock'
import { publishProblems } from '@/lib/admin/publish'
import { ProductEditor } from '@/components/admin/ProductEditor'

export const dynamic = 'force-dynamic'

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'products:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>products:read</code>
      </div>
    )
  }

  const perms = ctx.profile?.permissions ?? []
  const canWrite = !isConfigured || hasPermission(perms, 'products:write')
  const canPublish = !isConfigured || hasPermission(perms, 'products:publish')
  const canReadCost = !isConfigured || hasPermission(perms, 'products:cost_read')
  const canWriteCost = !isConfigured || hasPermission(perms, 'products:cost_write')

  let product: any = null
  let brands: any[] = []
  let categories: any[] = []
  let otherProducts: any[] = []
  let fittingTypes: string[] = []
  let publishNeeds: string[] = []

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [bRes, cRes, oRes, fRes] = await Promise.all([
        db.from('brands').select('id, name').order('name'),
        db.from('categories').select('id, name').order('name'),
        db.from('products').select('id, name').neq('id', id === 'new' ? '00000000-0000-0000-0000-000000000000' : id).limit(50),
        db.from('fitting_map').select('fits_product_type').order('fits_product_type'),
      ])
      brands = bRes.data ?? []
      categories = cRes.data ?? []
      otherProducts = oRes.data ?? []
      fittingTypes = [...new Set((fRes.data ?? []).map((row) => row.fits_product_type))]

      if (id !== 'new') {
        const { data } = await db
          .from('products')
          .select(
            `
            *,
            product_categories ( category_id, is_primary ),
            product_variants ( *, inventory_levels ( available_to_sell ) ),
            product_media ( * ),
            product_documents ( * ),
            product_relations!product_relations_product_id_fkey ( related_product_id, relation_type )
          `
          )
          .eq('id', id)
          .single()

        if (!data) notFound()
        if (!canReadCost && Array.isArray(data.product_variants)) {
          data.product_variants = data.product_variants.map((v: any) => {
            const { cost_price_gbp: _omitted, ...rest } = v
            return rest
          })
        }
        product = { ...data, product_variants: (data.product_variants ?? []).map(withStock) }
        if (data.status !== 'published') publishNeeds = await publishProblems(db, id)
      }
    }
  }

  return (
    <ProductEditor
      mode={id === 'new' ? 'create' : 'edit'}
      initialProduct={product}
      brands={brands}
      categories={categories}
      otherProducts={otherProducts}
      fittingTypes={fittingTypes}
      publishNeeds={publishNeeds}
      canWrite={canWrite}
      canPublish={canPublish}
      canReadCost={canReadCost}
      canWriteCost={canWriteCost}
    />
  )
}
