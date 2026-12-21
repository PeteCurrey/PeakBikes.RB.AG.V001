import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { products as staticProducts } from '@/data/products.js'
import { brands as staticBrands } from '@/data/brands.js'

export interface StorefrontProduct {
  id: string | number
  slug: string
  name: string
  brand: string
  category: string
  subcategory: string | null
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
}

/**
 * Fetches live published products from Supabase for the public storefront.
 * Falls back to static src/data/products.js only if Supabase tables are not yet migrated.
 */
export async function getPublishedStorefrontProducts(): Promise<{
  source: 'supabase' | 'static_fallback'
  products: StorefrontProduct[]
}> {
  if (!isSupabaseConfigured()) {
    return { source: 'static_fallback', products: staticProducts as unknown as StorefrontProduct[] }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { source: 'static_fallback', products: staticProducts as unknown as StorefrontProduct[] }
  }

  const { data, error } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, product_type, subtype, status, price_gbp, compare_at_gbp,
      in_stock, is_featured, image_url, gallery, description, highlights, specs, geometry, tags,
      merchandising_flags,
      brands ( name ),
      categories ( name, slug ),
      product_variants ( id, sku, title, price_gbp, compare_at_gbp, stock_count, option_values, is_active ),
      product_media ( url, is_primary, sort_order )
    `
    )
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })

  if (error || !data || data.length === 0) {
    return { source: 'static_fallback', products: staticProducts as unknown as StorefrontProduct[] }
  }

  const mapped: StorefrontProduct[] = data.map((p: any) => {
    const mediaList = ((p.product_media as any[]) ?? []).sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
    const primary = mediaList.find((m) => m.is_primary)?.url ?? p.image_url ?? mediaList[0]?.url ?? ''
    const gallery = mediaList.length > 0 ? mediaList.map((m) => m.url) : p.gallery ?? []
    const activeVariants = ((p.product_variants as any[]) ?? []).filter((v) => v.is_active !== false)
    const totalStock = activeVariants.reduce((sum, v) => sum + Number(v.stock_count ?? 0), 0)
    const price = Number(p.price_gbp)
    const rrp = p.compare_at_gbp !== null ? Number(p.compare_at_gbp) : null
    const specs = p.specs ?? {}

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brands?.name ?? 'Peak Bikes',
      category: p.categories?.name ?? p.subtype ?? 'Bikes',
      subcategory: p.subtype ?? p.categories?.slug ?? null,
      wheelSize: specs['Wheel Size'] || undefined,
      travel: specs['Suspension Travel'] || undefined,
      frameMaterial: specs['Frame Material'] || undefined,
      price,
      rrp,
      badge: rrp && rrp > price ? `Save £${Math.round(rrp - price)}` : p.merchandising_flags?.new_arrival ? 'New' : null,
      image: primary,
      gallery,
      inStock: Boolean(p.in_stock) && (activeVariants.length === 0 || totalStock > 0),
      stockCount: activeVariants.length > 0 ? totalStock : p.in_stock ? 5 : 0,
      leadTime: 'Order before 3pm for Next Day Delivery',
      isFeatured: Boolean(p.is_featured),
      description: p.description ?? '',
      highlights: Array.isArray(p.highlights) ? p.highlights : [],
      specs,
      geometry: p.geometry ?? {},
      tags: Array.isArray(p.tags) ? p.tags : [],
      variants: activeVariants.map((v) => ({
        id: v.id,
        sku: v.sku,
        title: v.title,
        price: Number(v.price_gbp),
        compareAt: v.compare_at_gbp !== null ? Number(v.compare_at_gbp) : null,
        stockCount: Number(v.stock_count ?? 0),
        optionValues: v.option_values ?? {},
      })),
    }
  })

  return { source: 'supabase', products: mapped }
}

export async function getPublishedStorefrontBrands(): Promise<{
  source: 'supabase' | 'static_fallback'
  brands: StorefrontBrand[]
}> {
  if (!isSupabaseConfigured()) {
    return { source: 'static_fallback', brands: staticBrands as unknown as StorefrontBrand[] }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { source: 'static_fallback', brands: staticBrands as unknown as StorefrontBrand[] }
  }

  const { data, error } = await supabase
    .from('brands')
    .select('id, slug, name, description, logo_url, sort_order, is_active')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })

  if (error || !data || data.length === 0) {
    return { source: 'static_fallback', brands: staticBrands as unknown as StorefrontBrand[] }
  }

  const mapped: StorefrontBrand[] = data.map((b: any) => ({
    id: b.slug,
    slug: b.slug,
    name: b.name,
    logo: b.logo_url ?? null,
    url: `/brands/${b.slug}`,
    initial: b.name.slice(0, 4).toUpperCase(),
    color: '#2DD4BF',
    description: b.description ?? null,
  }))

  return { source: 'supabase', brands: mapped }
}
