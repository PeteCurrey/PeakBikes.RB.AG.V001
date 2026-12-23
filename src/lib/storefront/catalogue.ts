import { provenText } from '@/config/claims'
import { hasPublicBrandPage } from '@/config/facts'
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server'

export interface StorefrontProduct {
  id: string | number
  slug: string
  name: string
  brand: string
  category: string
  subcategory: string | null
  productType?: 'bicycle' | 'component' | 'accessory'
  wheelSize?: string
  travel?: string
  frameMaterial?: string
  price: number
  rrp: number | null
  badge?: string | null
  image: string
  gallery: string[]
  inStock: boolean
  stockCount: number
  leadTime?: string
  rating?: number
  reviewsCount?: number
  isFeatured: boolean
  description: string
  highlights: string[]
  specs: Record<string, string>
  geometry: Record<string, string>
  tags: string[]
  variants: {
    id: string
    sku: string
    title: string
    price: number
    compareAt: number | null
    stockCount: number
    optionValues: Record<string, string>
  }[]
}

export interface StorefrontBrand {
  id: string
  slug: string
  name: string
  logo: string | null
  url: string
  initial: string
  color: string
  description?: string | null
  tagline?: string | null
  brandKind?: 'manufacturer' | 'house' | 'flagship'
  priorityTier?: 'P1' | 'P2' | 'P3'
  publicationStatus?: 'draft' | 'published' | 'archived'
  isIndexed?: boolean
}

/**
 * Fetches live published products from Supabase for the public storefront.
 * Never silently falls back to static sample data when Supabase is unavailable.
 */
export async function getPublishedStorefrontProducts(): Promise<{
  source: 'supabase' | 'unavailable'
  products: StorefrontProduct[]
}> {
  if (!isSupabaseConfigured()) {
    return { source: 'unavailable', products: [] }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { source: 'unavailable', products: [] }
  }

  const { data, error } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, product_type, subtype, status, price_gbp, compare_at_gbp,
      in_stock, is_featured, image_url, gallery, description, highlights, specs, geometry, tags,
      merchandising_flags,
      brands!products_brand_id_fkey ( name ),
      categories!products_category_id_fkey ( name, slug ),
      product_variants (
        id, sku, title, price_gbp, compare_at_gbp, stock_count, option_values, is_active,
        inventory_levels ( available_to_sell, on_hand, reserved )
      ),
      product_media ( url, is_primary, sort_order )
    `
    )
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    return { source: 'unavailable', products: [] }
  }

  if (!data || data.length === 0) {
    return { source: 'supabase', products: [] }
  }

  const mapped: StorefrontProduct[] = data.map((p: any) => {
    const mediaList = ((p.product_media as any[]) ?? []).sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
    const primary = mediaList.find((m) => m.is_primary)?.url ?? p.image_url ?? mediaList[0]?.url ?? ''
    const gallery = mediaList.length > 0 ? mediaList.map((m) => m.url) : p.gallery ?? []
    const activeVariants = ((p.product_variants as any[]) ?? []).filter((v) => v.is_active !== false)
    const mappedVariants = activeVariants.map((v) => {
      const levels = Array.isArray(v.inventory_levels) ? v.inventory_levels : []
      // inventory_levels.available_to_sell is the authoritative stock ledger
      const authoritativeStock =
        levels.length > 0
          ? levels.reduce(
              (sum: number, lvl: any) => sum + Math.max(0, Number(lvl.available_to_sell ?? 0)),
              0
            )
          : 0

      return {
        id: v.id,
        sku: v.sku,
        title: v.title,
        price: Number(v.price_gbp),
        compareAt: v.compare_at_gbp !== null ? Number(v.compare_at_gbp) : null,
        stockCount: authoritativeStock,
        optionValues: v.option_values ?? {},
      }
    })
    const totalStock = mappedVariants.reduce((sum, v) => sum + v.stockCount, 0)
    const price = Number(p.price_gbp)
    const rrp = p.compare_at_gbp !== null ? Number(p.compare_at_gbp) : null
    const specs = p.specs ?? {}

    const isInStock =
      mappedVariants.length > 0 ? Boolean(p.in_stock) && totalStock > 0 : Boolean(p.in_stock)

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brands?.name ?? 'Peak Bikes',
      category: p.categories?.name ?? p.subtype ?? 'Bikes',
      subcategory: p.subtype ?? p.categories?.slug ?? null,
      productType: p.product_type,
      wheelSize: specs['Wheel Size'] || undefined,
      travel: specs['Suspension Travel'] || undefined,
      frameMaterial: specs['Frame Material'] || undefined,
      price,
      rrp,
      badge: rrp && rrp > price ? `Save £${Math.round(rrp - price)}` : p.merchandising_flags?.new_arrival ? 'New' : null,
      image: primary,
      gallery,
      inStock: isInStock,
      stockCount: mappedVariants.length > 0 ? totalStock : 0,
      leadTime: isInStock ? 'In stock' : 'Currently out of stock',
      isFeatured: Boolean(p.is_featured),
      description: p.description ?? '',
      highlights: Array.isArray(p.highlights) ? p.highlights : [],
      specs,
      geometry: p.geometry ?? {},
      tags: Array.isArray(p.tags) ? p.tags : [],
      variants: mappedVariants,
    }
  })

  return { source: 'supabase', products: mapped }
}

export async function getPublishedStorefrontBrands(): Promise<{
  source: 'supabase' | 'unavailable'
  brands: StorefrontBrand[]
}> {
  if (!isSupabaseConfigured()) {
    return { source: 'unavailable', brands: [] }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { source: 'unavailable', brands: [] }
  }

  const { data, error } = await supabase
    .from('brands')
    .select(
      'id, slug, name, description, tagline, logo_url, brand_kind, priority_tier, publication_status, is_indexed, brand_palette, sort_order, is_active'
    )
    .eq('is_active', true)
    .neq('publication_status', 'archived')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })

  if (error) {
    return { source: 'unavailable', brands: [] }
  }

  if (!data || data.length === 0) {
    return { source: 'supabase', brands: [] }
  }

  const mapped: StorefrontBrand[] = data.filter((b: any) => hasPublicBrandPage(b.slug)).map((b: any) => ({
    id: b.slug,
    slug: b.slug,
    name: b.name,
    logo: b.logo_url ?? null,
    url: `/brands/${b.slug}`,
    initial: b.name.slice(0, 4).toUpperCase(),
    color: b.brand_palette?.accent || '#739376',
    description: provenText(b.description) || null,
    tagline: provenText(b.tagline) || null,
    brandKind: b.brand_kind ?? 'manufacturer',
    priorityTier: b.priority_tier ?? 'P3',
    publicationStatus: b.publication_status ?? 'draft',
    isIndexed: Boolean(b.is_indexed),
  }))

  return { source: 'supabase', brands: mapped }
}
