import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import {
  MANAGED_STOREFRONT_PAGES,
  buildDefaultBlocksForManagedPage,
} from '@/lib/admin/merchandising'
import { getPublishedStorefrontBrands, getPublishedStorefrontProducts } from '@/lib/storefront/catalogue'

export interface MerchandisingStudioPayload {
  authorized: boolean
  isConfigured: boolean
  isDbReady: boolean
  permissions: {
    canWriteCms: boolean
    canPublishCms: boolean
    canManageMedia: boolean
    canManageMerchandising: boolean
    canWriteSeo: boolean
  }
  pages: any[]
  collections: any[]
  mediaAssets: any[]
  seoMetadata: any[]
  merchandisingConfig: {
    featuredProductSlugs: string[]
    newArrivalSlugs: string[]
    featuredBrandSlugs: string[]
    campaignPriorityCollectionSlug: string | null
  }
  catalogueProducts: { slug: string; name: string; brand: string; category: string; price: number; inStock: boolean; image: string }[]
  catalogueBrands: { slug: string; name: string }[]
}

export async function loadMerchandisingStudioPayload(): Promise<MerchandisingStudioPayload> {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'cms:read'))) {
    return {
      authorized: false,
      isConfigured,
      isDbReady: false,
      permissions: {
        canWriteCms: false,
        canPublishCms: false,
        canManageMedia: false,
        canManageMerchandising: false,
        canWriteSeo: false,
      },
      pages: [],
      collections: [],
      mediaAssets: [],
      seoMetadata: [],
      merchandisingConfig: {
        featuredProductSlugs: [],
        newArrivalSlugs: [],
        featuredBrandSlugs: [],
        campaignPriorityCollectionSlug: null,
      },
      catalogueProducts: [],
      catalogueBrands: [],
    }
  }

  const perms = ctx.profile?.permissions ?? []
  const permissions = {
    canWriteCms: !isConfigured || hasPermission(perms, 'cms:write'),
    canPublishCms: !isConfigured || hasPermission(perms, 'cms:publish'),
    canManageMedia: !isConfigured || hasPermission(perms, 'media:manage'),
    canManageMerchandising: !isConfigured || hasPermission(perms, 'merchandising:manage'),
    canWriteSeo: !isConfigured || hasPermission(perms, 'seo:write'),
  }

  const [{ products }, { brands }] = await Promise.all([
    getPublishedStorefrontProducts(),
    getPublishedStorefrontBrands(),
  ])

  const catalogueProducts = products.map((p) => ({
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: p.category,
    price: p.price,
    inStock: p.inStock,
    image: p.image,
  }))
  const catalogueBrands = brands.map((b) => ({ slug: b.slug || b.id, name: b.name }))

  const defaultPages = MANAGED_STOREFRONT_PAGES.map((target) => {
    const def = buildDefaultBlocksForManagedPage(target.slug)
    return {
      id: `default-${target.slug}`,
      slug: target.slug,
      route_path: target.routePath,
      page_type: target.pageType,
      title: def.title,
      hero_image_url: def.heroImageUrl,
      mobile_hero_image_url: def.heroImageUrl,
      hero_focal_point: 'center center',
      hero_overlay: 'dark-gradient',
      blocks_json: def.blocks,
      status: 'published',
      published_version: 1,
      updated_at: new Date().toISOString(),
      cms_page_revisions: [],
      isDefaultFallback: true,
    }
  })

  const defaultConfig = {
    featuredProductSlugs: ['enduro-carbon-pro-29', 'summit-drive-e-mtb', 'trail-scout-hardtail-29'],
    newArrivalSlugs: ['summit-drive-e-mtb', 'gravity-dh-9-factory'],
    featuredBrandSlugs: ['peak-bikes', 'fox', 'rockshox', 'shimano', 'sram', 'maxxis'],
    campaignPriorityCollectionSlug: null,
  }

  if (!isConfigured) {
    return {
      authorized: true,
      isConfigured: false,
      isDbReady: false,
      permissions,
      pages: defaultPages,
      collections: [],
      mediaAssets: [],
      seoMetadata: [],
      merchandisingConfig: defaultConfig,
      catalogueProducts,
      catalogueBrands,
    }
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return {
      authorized: true,
      isConfigured: true,
      isDbReady: false,
      permissions,
      pages: defaultPages,
      collections: [],
      mediaAssets: [],
      seoMetadata: [],
      merchandisingConfig: defaultConfig,
      catalogueProducts,
      catalogueBrands,
    }
  }

  const [pagesRes, colsRes, mediaRes, seoRes, cfgRes] = await Promise.all([
    db
      .from('cms_pages')
      .select('*, cms_page_revisions(id, revision_number, title, status, change_summary, content_json, created_at)')
      .order('updated_at', { ascending: false })
      .limit(100),
    db
      .from('storefront_collections')
      .select('*, storefront_collection_products(id, product_slug, display_order)')
      .order('display_order', { ascending: true }),
    db.from('storefront_media_assets').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('seo_metadata').select('*').order('updated_at', { ascending: false }).limit(200),
    db
      .from('storefront_merchandising_config')
      .select('value_json')
      .eq('key', 'storefront_merchandising_global')
      .maybeSingle(),
  ])

  const isDbReady = !pagesRes.error && !colsRes.error && !mediaRes.error
  const dbPages = pagesRes.data ?? []
  const bySlug = new Map(dbPages.map((p: any) => [p.slug, p]))
  const mergedPages = [
    ...MANAGED_STOREFRONT_PAGES.map((t) => bySlug.get(t.slug) ?? defaultPages.find((d) => d.slug === t.slug)!),
    ...dbPages.filter((p: any) => !MANAGED_STOREFRONT_PAGES.some((t) => t.slug === p.slug)),
  ]

  return {
    authorized: true,
    isConfigured: true,
    isDbReady,
    permissions,
    pages: mergedPages,
    collections: colsRes.data ?? [],
    mediaAssets: mediaRes.data ?? [],
    seoMetadata: seoRes.data ?? [],
    merchandisingConfig: (cfgRes.data?.value_json as any) ?? defaultConfig,
    catalogueProducts,
    catalogueBrands,
  }
}
