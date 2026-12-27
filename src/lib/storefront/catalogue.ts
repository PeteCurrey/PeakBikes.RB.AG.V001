import { correctQuery, vocabulary } from './spelling'
import { provenText } from '@/config/claims'
import { hasPublicBrandPage } from '@/config/facts'
import type { SupabaseClient } from '@supabase/supabase-js'
import { sectionsForProduct } from '@/config/shop'
import { createSupabasePublicClient, createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'
import type { Supply } from './availability'

export interface StorefrontProduct {
  id: string | number
  slug: string
  name: string
  brand: string
  brandSlug: string | null
  category: string
  subcategory: string | null
  productType?: 'bicycle' | 'component' | 'accessory'
  wheelSize?: string
  travel?: string
  frameMaterial?: string
  /** The lowest price of any size or colour. */
  price: number
  priceVaries: boolean
  rrp: number | null
  badge?: string | null
  image: string
  gallery: string[]
  inStock: boolean
  stockCount: number
  supply: Supply
  ownStock: number
  leadTimeDays: number | null
  fittingType: string | null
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
    ownStock: number
    supplierStock: number
    supply: Supply
    leadTimeDays: number | null
    shippingClass: string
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

const PRODUCT_COLUMNS = `
  id, slug, name, product_type, subtype, price_gbp, compare_at_gbp, in_stock, is_featured, image_url, gallery,
  description, short_description, highlights, specs, geometry, tags, merchandising_flags, fitting_type,
  brands!products_brand_id_fkey ( name, slug ),
  categories!products_category_id_fkey ( name, slug ),
  product_variants ( id, sku, title, price_gbp, compare_at_gbp, option_values, is_active, sort_order, shipping_class ),
  product_media ( url, alt_text, media_type, is_primary, sort_order )
`

interface SupplyRow {
  variant_id: string
  own_stock: number
  supply: Supply
  orderable: number
  lead_time_days: number | null
}

const BEST: Supply[] = ['stock', 'supplier', 'unconfirmed', 'none']

function mapProduct(p: any, supplies: Map<string, SupplyRow>, full: boolean): StorefrontProduct {
  const byOrder = (a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  const media = ((p.product_media as any[]) ?? []).filter((m) => m.media_type !== 'video')
    .sort((a, b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)) || byOrder(a, b))
  const gallery: string[] = media.length > 0 ? media.map((m) => m.url) : p.gallery ?? []
  const variants = ((p.product_variants as any[]) ?? []).filter((v) => v.is_active !== false).sort(byOrder).map((v) => {
    const row = supplies.get(v.id)
    // Staff can take a product off sale without unpublishing it
    const supply: Supply = p.in_stock === false ? 'none' : row?.supply ?? 'none'
    const own = supply === 'none' ? 0 : Number(row?.own_stock ?? 0)
    const orderable = supply === 'none' ? 0 : Number(row?.orderable ?? 0)
    return {
      id: v.id,
      sku: v.sku,
      title: v.title,
      price: Number(v.price_gbp),
      compareAt: v.compare_at_gbp !== null ? Number(v.compare_at_gbp) : null,
      // The most that one line can hold: all from us, or all from the supplier
      stockCount: Math.max(own, orderable),
      ownStock: own,
      supplierStock: orderable,
      supply,
      leadTimeDays: row?.lead_time_days ?? null,
      shippingClass: v.shipping_class || 'standard',
      optionValues: v.option_values ?? {},
    }
  })
  const price = variants.length > 0 ? Math.min(...variants.map((v) => v.price)) : Number(p.price_gbp)
  const cheapest = variants.find((v) => v.price === price)
  const rrp = cheapest?.compareAt ?? (p.compare_at_gbp !== null ? Number(p.compare_at_gbp) : null)
  const best = variants.reduce<(typeof variants)[number] | null>((top, v) => (!top || BEST.indexOf(v.supply) < BEST.indexOf(top.supply) ? v : top), null)
  const specs = p.specs ?? {}

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brands?.name ?? '',
    brandSlug: p.brands?.slug ?? null,
    category: p.categories?.name ?? sectionsForProduct(p.product_type, p.subtype)[0]?.title ?? 'Shop',
    subcategory: p.subtype ?? p.categories?.slug ?? null,
    productType: p.product_type,
    wheelSize: specs['Wheel Size'] || undefined,
    travel: specs['Suspension Travel'] || undefined,
    frameMaterial: specs['Frame Material'] || undefined,
    price,
    priceVaries: new Set(variants.map((v) => v.price)).size > 1,
    rrp: rrp && rrp > price ? rrp : null,
    badge: p.merchandising_flags?.new_arrival ? 'New' : null,
    image: gallery[0] ?? p.image_url ?? '',
    gallery,
    supply: best?.supply ?? 'none',
    ownStock: variants.reduce((sum, v) => sum + v.ownStock, 0),
    leadTimeDays: best?.leadTimeDays ?? null,
    inStock: variants.some((v) => v.stockCount > 0),
    stockCount: variants.reduce((sum, v) => sum + v.stockCount, 0),
    isFeatured: Boolean(p.is_featured),
    fittingType: p.fitting_type ?? null,
    description: full ? p.description ?? p.short_description ?? '' : (p.short_description ?? p.description ?? '').slice(0, 300),
    highlights: full && Array.isArray(p.highlights) ? p.highlights : [],
    specs: full ? specs : {},
    geometry: full ? p.geometry ?? {} : {},
    tags: Array.isArray(p.tags) ? p.tags : [],
    variants,
  }
}

async function mapRows(db: SupabaseClient, rows: any[], full: boolean): Promise<StorefrontProduct[]> {
  const variantIds = rows.flatMap((p) => ((p.product_variants as any[]) ?? []).map((v) => v.id))
  const supplies = new Map<string, SupplyRow>()
  if (variantIds.length > 0) {
    const { data, error } = await db.rpc('variant_supply', { p_variant_ids: variantIds })
    if (error) throw new Error(`variant_supply: ${error.message}`)
    for (const row of (data ?? []) as SupplyRow[]) supplies.set(row.variant_id, row)
  }
  return rows.map((row) => mapProduct(row, supplies, full))
}

/** Published products by id, in the order asked for. Ids that are not on sale are left out. */
export async function getProductsByIds(ids: string[], full = false): Promise<StorefrontProduct[]> {
  const db = createSupabaseServiceClient()
  if (!db || ids.length === 0) return []
  const { data, error } = await db.from('products').select(PRODUCT_COLUMNS).eq('status', 'published').in('id', ids)
  if (error) throw new Error(`products: ${error.message}`)
  const products = await mapRows(db, data ?? [], full)
  return ids.map((id) => products.find((p) => p.id === id)).filter((p): p is StorefrontProduct => Boolean(p))
}

export async function getProductsBySlugs(slugs: string[]): Promise<StorefrontProduct[]> {
  const db = createSupabaseServiceClient()
  if (!db || slugs.length === 0) return []
  const { data } = await db.from('products').select('id, slug').eq('status', 'published').in('slug', slugs)
  const ids = slugs.map((slug) => data?.find((row) => row.slug === slug)?.id).filter((id): id is string => Boolean(id))
  return getProductsByIds(ids)
}

export async function getProductBySlug(slug: string): Promise<StorefrontProduct | null> {
  const db = createSupabaseServiceClient()
  if (!db) return null
  const { data, error } = await db.from('products').select(PRODUCT_COLUMNS).eq('status', 'published').eq('slug', slug).maybeSingle()
  if (error) throw new Error(`product: ${error.message}`)
  return data ? (await mapRows(db, [data], true))[0] : null
}

export interface CatalogueQuery {
  types?: string[]
  kinds?: string[]
  brand?: string
  q?: string
  sale?: boolean
  filters?: Record<string, string[]>
  facets?: string[]
  min?: number
  max?: number
  stock?: 'now' | 'any'
  sort?: string
  limit?: number
  offset?: number
}
export interface CatalogueResult {
  /** False when the shop could not be read. Never confused with "nothing here". */
  available: boolean
  total: number
  sectionTotal: number
  products: StorefrontProduct[]
  price: { min: number; max: number } | null
  stock: { now: number; any: number }
  facets: Record<string, { value: string; label: string; count: number }[]>
}

const NOTHING: CatalogueResult = { available: false, total: 0, sectionTotal: 0, products: [], price: null, stock: { now: 0, any: 0 }, facets: {} }

/** Filtering, counting, sorting and paging all happen in the database. */
async function catalogueWords(db: NonNullable<ReturnType<typeof createSupabaseServiceClient>>) {
  const [products, brands] = await Promise.all([
    db.from('products').select('name').eq('status', 'published').limit(1000),
    db.from('brands').select('name').limit(1000),
  ])
  return vocabulary([...(products.data ?? []), ...(brands.data ?? [])].map((row) => row.name))
}

export async function searchCatalogue(query: CatalogueQuery, full = false, corrected = false): Promise<CatalogueResult> {
  const db = createSupabaseServiceClient()
  if (!db) return NOTHING
  try {
    const { data, error } = await db.rpc('search_catalogue', { p: query })
    if (error) throw new Error(error.message)
    const found = data as any
    if (query.q && !Number(found.total) && !corrected) {
      const q = correctQuery(query.q, await catalogueWords(db))
      if (q) return searchCatalogue({ ...query, q }, full, true)
    }
    return {
      available: true,
      total: Number(found.total),
      sectionTotal: Number(found.section_total),
      products: await getProductsByIds(found.ids, full),
      price: found.price?.min == null ? null : found.price,
      stock: found.stock,
      facets: found.facets,
    }
  } catch (error: any) {
    console.error('[catalogue] search failed', { message: error?.message })
    return NOTHING
  }
}

/** The whole catalogue, page by page, for server work that needs all of it. Never send this to a page. */
export async function getPublishedStorefrontProducts(query: CatalogueQuery = {}): Promise<{
  source: 'supabase' | 'unavailable'
  products: StorefrontProduct[]
}> {
  const products: StorefrontProduct[] = []
  for (let offset = 0; ; offset += PAGE) {
    const page = await searchCatalogue({ ...query, limit: PAGE, offset }, true)
    if (!page.available) return { source: 'unavailable', products: [] }
    products.push(...page.products)
    if (offset + PAGE >= page.total) return { source: 'supabase', products }
  }
}
const PAGE = 200

/** Everything on sale, for the sitemap. */
export async function getPublishedProductPages(): Promise<{ slug: string; updatedAt: string }[]> {
  const db = createSupabaseServiceClient()
  if (!db) return []
  const pages: { slug: string; updatedAt: string }[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('products').select('slug, updated_at').eq('status', 'published').order('id').range(from, from + 999)
    if (error) {
      console.error('[catalogue] product addresses failed', { message: error.message })
      return pages
    }
    pages.push(...(data ?? []).map((row) => ({ slug: row.slug, updatedAt: row.updated_at })))
    if ((data ?? []).length < 1000) return pages
  }
}

export interface CatalogueCount {
  product_type: string
  subtype: string | null
  brand_slug: string | null
  products: number
}
export async function getCatalogueCounts(): Promise<CatalogueCount[]> {
  const db = createSupabaseServiceClient()
  if (!db) return []
  const { data, error } = await db.rpc('catalogue_counts')
  if (error) console.error('[catalogue] counts failed', { message: error.message })
  return (data as CatalogueCount[] | null) ?? []
}

/** Products like this one: chosen by staff first, then the same kind. */
export async function getRelatedProducts(product: StorefrontProduct, limit = 4): Promise<StorefrontProduct[]> {
  const db = createSupabaseServiceClient()
  if (!db) return []
  const { data } = await db.from('product_relations').select('related_product_id, sort_order').eq('product_id', product.id).order('sort_order')
  const chosen = await getProductsByIds((data ?? []).map((row) => row.related_product_id).slice(0, limit))
  if (chosen.length >= limit || !product.subcategory) return chosen
  const same = await searchCatalogue({ types: product.productType ? [product.productType] : undefined, kinds: [product.subcategory], limit: limit + chosen.length + 1 })
  const seen = new Set([product.id, ...chosen.map((p) => p.id)])
  return [...chosen, ...same.products.filter((p) => !seen.has(p.id))].slice(0, limit)
}

export interface ProductReview {
  id: string
  author: string
  rating: number
  title: string | null
  body: string
  date: string
}
/** Approved reviews from people who bought the product. Nothing else is shown or counted. */
export async function getProductReviews(productId: string | number): Promise<ProductReview[]> {
  const db = createSupabaseServiceClient()
  if (!db) return []
  const { data } = await db
    .from('product_reviews')
    .select('id, author_name, rating, title, body, created_at')
    .eq('product_id', productId)
    .eq('status', 'approved')
    .eq('is_verified_purchase', true)
    .order('created_at', { ascending: false })
    .limit(50)
  return (data ?? []).map((r) => ({ id: r.id, author: r.author_name, rating: r.rating, title: r.title, body: r.body, date: r.created_at }))
}

export async function getPublishedStorefrontBrands(): Promise<{
  source: 'supabase' | 'unavailable'
  brands: StorefrontBrand[]
}> {
  if (!isSupabaseConfigured()) {
    return { source: 'unavailable', brands: [] }
  }

  const supabase = createSupabasePublicClient()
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

let chatCatalogue: { at: number; products: Promise<StorefrontProduct[]> } | null = null
/** For the chat assistant, which reads everything on each message. Kept for a minute so a busy chat does not reload it. */
export function getChatCatalogue(): Promise<StorefrontProduct[]> {
  if (!chatCatalogue || Date.now() - chatCatalogue.at > 60_000) {
    chatCatalogue = { at: Date.now(), products: getPublishedStorefrontProducts().then((result) => result.products) }
  }
  return chatCatalogue.products
}
