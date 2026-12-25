import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { readAll, withStock } from '@/lib/admin/stock'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { ProductsManager } from '@/components/admin/ProductsManager'

export const dynamic = 'force-dynamic'

export default async function AdminProductsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'products:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>products:read</code>
      </div>
    )
  }

  const canWrite = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'products:write')
  const canPublish = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'products:publish')

  let products: any[] = []
  let brands: any[] = []
  let categories: any[] = []
  let isDbReady = false

  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [pRes, bRes, cRes] = await Promise.all([
        readAll((from, to) => db
          .from('products')
          .select(
            `
            id, slug, name, product_type, subtype, status, price_gbp, compare_at_gbp, in_stock, updated_at,
            brands!products_brand_id_fkey ( id, name ),
            categories!products_category_id_fkey ( id, name ),
            product_variants ( id, sku, inventory_levels ( available_to_sell ) )
          `
          )
          .order('updated_at', { ascending: false })
          .order('id')
          .range(from, to)),
        db.from('brands').select('id, name').order('name', { ascending: true }),
        db.from('categories').select('id, name').order('name', { ascending: true }),
      ])

      if (!pRes.error) {
        isDbReady = true
        products = pRes.data.map((product) => ({ ...product, product_variants: (product.product_variants ?? []).map(withStock) }))
        brands = bRes.data ?? []
        categories = cRes.data ?? []
      }
    }
  }

  return (
    <ProductsManager
      initialProducts={products}
      brands={brands}
      categories={categories}
      canWrite={canWrite}
      canPublish={canPublish}
      isDbReady={isDbReady}
    />
  )
}
