import { provenText } from '@/config/claims'
import { hasPublicBrandPage } from '@/config/facts'
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { getPublishedStorefrontProducts, type StorefrontProduct } from '@/lib/storefront/catalogue'
import {
  getBrandProfileFallback,
  type BrandEditorialContent,
  type BrandFaqItem,
  type BrandKind,
  type BrandPalette,
  type BrandPriorityTier,
  type BrandVisualTheme,
} from './brand-profiles'

export type BrandPublicationStatus = 'draft' | 'published' | 'archived'
export type BrandSeoState = 'DRAFT' | 'PUBLISHED_NOINDEX' | 'PUBLISHED_INDEXABLE'

export interface CatalogueBrandPageData {
  id: string
  slug: string
  name: string
  brandKind: BrandKind
  priorityTier: BrandPriorityTier
  tagline: string
  description: string
  logoUrl: string | null
  heroImageUrl: string | null
  heroAlt: string
  websiteUrl: string | null
  palette: BrandPalette
  visualTheme: BrandVisualTheme
  disciplines: string[]
  editorial: BrandEditorialContent
  faqs: BrandFaqItem[]
  publicationStatus: BrandPublicationStatus
  isIndexed: boolean
  seoState: BrandSeoState
  seo: {
    title: string
    description: string
    canonicalUrl: string
    ogImageUrl: string | null
    robotsIndex: boolean
    robotsFollow: boolean
  }
  products: StorefrontProduct[]
  featuredProducts: StorefrontProduct[]
  categories: { name: string; slug: string; count: number; href: string }[]
  relatedBrands: { slug: string; name: string; tagline: string | null; brandKind: BrandKind }[]
  classificationNotes: string[]
}

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://peakbikes.co.uk'

/**
 * Excluded from Fox Racing curated merchandising until FOX Factory is separated by owner approval.
 */
const FOX_RACING_CURATION_EXCLUSION_SLUGS = new Set(['fox-38-factory-grip2'])

export function evaluateBrandIndexingEligibility(input: {
  slug: string
  publicationStatus: string | null | undefined
  isIndexed: boolean | null | undefined
  productCount: number
  editorialQualityApproved: boolean
  seoTitle?: string | null
  seoDescription?: string | null
}): {
  state: BrandSeoState
  robotsIndex: boolean
  robotsFollow: boolean
  sitemapEligible: boolean
} {
  if (input.publicationStatus !== 'published') {
    return {
      state: 'DRAFT',
      robotsIndex: false,
      robotsFollow: false,
      sitemapEligible: false,
    }
  }

  // Zero-SKU brands must always remain noindex
  if (input.productCount <= 0) {
    return {
      state: 'PUBLISHED_NOINDEX',
      robotsIndex: false,
      robotsFollow: true,
      sitemapEligible: false,
    }
  }

  // Fox Racing cannot be indexed until its Fox 38 product classification is resolved
  if (input.slug === 'fox') {
    return {
      state: 'PUBLISHED_NOINDEX',
      robotsIndex: false,
      robotsFollow: true,
      sitemapEligible: false,
    }
  }

  const hasValidMetadata = Boolean(input.seoTitle?.trim() && input.seoDescription?.trim())
  const meetsDepthGate =
    input.productCount >= 2 || (input.productCount === 1 && input.editorialQualityApproved)

  const eligible = Boolean(input.isIndexed) && hasValidMetadata && meetsDepthGate

  if (!eligible) {
    return {
      state: 'PUBLISHED_NOINDEX',
      robotsIndex: false,
      robotsFollow: true,
      sitemapEligible: false,
    }
  }

  return {
    state: 'PUBLISHED_INDEXABLE',
    robotsIndex: true,
    robotsFollow: true,
    sitemapEligible: true,
  }
}

function mapCategoryHref(categorySlug: string, brandName: string): string {
  const encoded = encodeURIComponent(brandName)
  if (categorySlug === 'helmets') return `/helmets?brand=${encoded}`
  if (categorySlug === 'clothing') return `/clothing?brand=${encoded}`
  if (categorySlug === 'components') return `/components?brand=${encoded}`
  if (categorySlug === 'accessories') return `/accessories?brand=${encoded}`
  if (categorySlug === 'electric-mtb') return `/bikes/electric?brand=${encoded}`
  if (categorySlug === 'full-suspension') return `/bikes/full-suspension?brand=${encoded}`
  if (categorySlug === 'hardtail') return `/bikes/hardtail?brand=${encoded}`
  return `/bikes/all?brand=${encoded}`
}

export async function getPublishedCatalogueBrandPageData(
  slug: string
): Promise<CatalogueBrandPageData | null> {
  if (!hasPublicBrandPage(slug)) return null
  if (!isSupabaseConfigured()) return null
  const supabase = await createSupabaseServerClient()
  if (!supabase) return null

  const { data: brandRow, error } = await supabase
    .from('brands')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .neq('publication_status', 'archived')
    .maybeSingle()

  if (error || !brandRow) return null

  const fallback = getBrandProfileFallback(brandRow.slug)

  const [prodRes, seoRes, featuredRes, relationsRes] = await Promise.all([
    getPublishedStorefrontProducts(),
    supabase
      .from('seo_metadata')
      .select('meta_title, meta_description, canonical_url, og_image_url, robots_index, robots_follow')
      .eq('entity_type', 'brand')
      .eq('entity_id', brandRow.id)
      .maybeSingle(),
    supabase
      .from('brand_featured_products')
      .select('product_id, sort_order')
      .eq('brand_id', brandRow.id)
      .order('sort_order', { ascending: true }),
    supabase
      .from('brand_relations')
      .select('related_brand_id, sort_order, brands!brand_relations_related_brand_id_fkey ( slug, name, tagline, brand_kind, is_active, publication_status )')
      .eq('brand_id', brandRow.id)
      .order('sort_order', { ascending: true }),
  ])

  const allProducts = prodRes.products
  const brandProducts = allProducts.filter(
    (p) => p.brand.toLowerCase() === brandRow.name.toLowerCase()
  )

  const classificationNotes: string[] = []
  const merchandisableProducts =
    brandRow.slug === 'fox'
      ? brandProducts.filter((p) => {
          if (FOX_RACING_CURATION_EXCLUSION_SLUGS.has(p.slug)) {
            classificationNotes.push(
              'Fox 38 Factory GRIP2 29" Fork is excluded from Fox Racing curated merchandising pending FOX Factory brand separation.'
            )
            return false
          }
          return true
        })
      : brandProducts

  const featuredIds = new Set((featuredRes.data ?? []).map((f: any) => String(f.product_id)))
  const featuredProducts =
    featuredIds.size > 0
      ? merchandisableProducts.filter((p) => featuredIds.has(String(p.id)))
      : merchandisableProducts.slice(0, 4)

  const catMap = new Map<string, { name: string; slug: string; count: number; href: string }>()
  for (const p of merchandisableProducts) {
    const catName = p.category || 'Components'
    const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const existing = catMap.get(catSlug)
    if (existing) {
      existing.count += 1
    } else {
      catMap.set(catSlug, {
        name: catName,
        slug: catSlug,
        count: 1,
        href: mapCategoryHref(catSlug, brandRow.name),
      })
    }
  }

  const dbEditorial =
    brandRow.editorial_content && typeof brandRow.editorial_content === 'object'
      ? (brandRow.editorial_content as Partial<BrandEditorialContent>)
      : {}

  const editorial: BrandEditorialContent = {
    summary: provenText(dbEditorial.summary) || provenText(brandRow.description) || fallback?.editorial.summary || '',
    knownFor: provenText(dbEditorial.knownFor) || fallback?.editorial.knownFor || '',
    buyingGuidance: provenText(dbEditorial.buyingGuidance) || fallback?.editorial.buyingGuidance || '',
    compatibilityNotes:
      Array.isArray(dbEditorial.compatibilityNotes) && dbEditorial.compatibilityNotes.length > 0
        ? dbEditorial.compatibilityNotes
        : fallback?.editorial.compatibilityNotes || [],
    keyFamilies:
      Array.isArray(dbEditorial.keyFamilies) && dbEditorial.keyFamilies.length > 0
        ? dbEditorial.keyFamilies
        : fallback?.editorial.keyFamilies || [],
    workshopNote: provenText(dbEditorial.workshopNote) || fallback?.editorial.workshopNote || '',
  }

  const faqs: BrandFaqItem[] =
    Array.isArray(brandRow.faqs) && brandRow.faqs.length > 0
      ? (brandRow.faqs as BrandFaqItem[]).filter((f) => provenText(f.answer) && provenText(f.question))
      : fallback?.faqs || []

  const seoTitle = provenText(seoRes.data?.meta_title) || fallback?.seoTitle || `${brandRow.name} | Peak Bikes`
  const seoDescription =
    provenText(seoRes.data?.meta_description) ||
    fallback?.seoDescription ||
    provenText(brandRow.description) ||
    editorial.summary.slice(0, 155)

  const indexing = evaluateBrandIndexingEligibility({
    slug: brandRow.slug,
    publicationStatus: brandRow.publication_status,
    isIndexed: brandRow.is_indexed,
    productCount: merchandisableProducts.length,
    editorialQualityApproved:
      Boolean(dbEditorial.summary && dbEditorial.buyingGuidance) ||
      Boolean(fallback?.editorialQualityApproved),
    seoTitle,
    seoDescription,
  })

  const relatedBrands = (relationsRes.data ?? [])
    .map((r: any) => r.brands)
    .filter((b: any) => b && b.is_active && b.publication_status === 'published' && hasPublicBrandPage(b.slug))
    .map((b: any) => ({
      slug: b.slug,
      name: b.name,
      tagline: b.tagline ?? null,
      brandKind: (b.brand_kind || 'manufacturer') as BrandKind,
    }))

  const palette: BrandPalette =
    brandRow.brand_palette && typeof brandRow.brand_palette === 'object' && brandRow.brand_palette.accent
      ? (brandRow.brand_palette as BrandPalette)
      : fallback?.palette || { primary: '#17191B', accent: '#4A6B4E', surface: '#F7F7F5', text: '#17191B' }

  return {
    id: brandRow.id,
    slug: brandRow.slug,
    name: brandRow.name,
    brandKind: (brandRow.brand_kind || fallback?.brandKind || 'manufacturer') as BrandKind,
    priorityTier: (brandRow.priority_tier || fallback?.priorityTier || 'P3') as BrandPriorityTier,
    tagline: provenText(brandRow.tagline) || fallback?.tagline || '',
    description: provenText(brandRow.description) || editorial.summary,
    logoUrl: brandRow.logo_url || null,
    heroImageUrl: brandRow.hero_image_url || null,
    heroAlt: brandRow.hero_alt || `${brandRow.name} at Peak Bikes`,
    websiteUrl: brandRow.website_url || fallback?.websiteUrl || null,
    palette,
    visualTheme: (brandRow.visual_theme || fallback?.visualTheme || 'light') as BrandVisualTheme,
    disciplines:
      Array.isArray(brandRow.disciplines) && brandRow.disciplines.length > 0
        ? brandRow.disciplines
        : fallback?.disciplines || [],
    editorial,
    faqs,
    publicationStatus: brandRow.publication_status as BrandPublicationStatus,
    isIndexed: Boolean(brandRow.is_indexed),
    seoState: indexing.state,
    seo: {
      title: seoTitle,
      description: seoDescription,
      canonicalUrl: seoRes.data?.canonical_url || `${BASE_URL}/brands/${brandRow.slug}`,
      ogImageUrl: seoRes.data?.og_image_url || brandRow.hero_image_url || null,
      robotsIndex: indexing.robotsIndex,
      robotsFollow: indexing.robotsFollow,
    },
    products: merchandisableProducts,
    featuredProducts,
    categories: Array.from(catMap.values()),
    relatedBrands,
    classificationNotes,
  }
}

export async function getIndexableBrandSlugsForSitemap(): Promise<string[]> {
  if (!isSupabaseConfigured()) return []
  const supabase = await createSupabaseServerClient()
  if (!supabase) return []

  const [{ data: brands }, prodRes] = await Promise.all([
    supabase
      .from('brands')
      .select('id, slug, name, publication_status, is_indexed, editorial_content')
      .eq('is_active', true)
      .eq('publication_status', 'published')
      .eq('is_indexed', true),
    getPublishedStorefrontProducts(),
  ])

  if (!brands || brands.length === 0) return []

  const eligibleSlugs: string[] = []
  for (const b of brands) {
    if (!hasPublicBrandPage(b.slug)) continue
    const fallback = getBrandProfileFallback(b.slug)
    const count = prodRes.products.filter(
      (p) =>
        p.brand.toLowerCase() === b.name.toLowerCase() &&
        !(b.slug === 'fox' && FOX_RACING_CURATION_EXCLUSION_SLUGS.has(p.slug))
    ).length

    const dbEd =
      b.editorial_content && typeof b.editorial_content === 'object'
        ? (b.editorial_content as Partial<BrandEditorialContent>)
        : {}

    const check = evaluateBrandIndexingEligibility({
      slug: b.slug,
      publicationStatus: b.publication_status,
      isIndexed: b.is_indexed,
      productCount: count,
      editorialQualityApproved:
        Boolean(dbEd.summary && dbEd.buyingGuidance) || Boolean(fallback?.editorialQualityApproved),
      seoTitle: fallback?.seoTitle || b.name,
      seoDescription: fallback?.seoDescription || b.name,
    })

    if (check.sitemapEligible) {
      eligibleSlugs.push(b.slug)
    }
  }

  return eligibleSlugs
}
