import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server'
import type { MerchandisingBlock } from '@/lib/admin/merchandising'

export interface PublishedStorefrontPageOverride {
  slug: string
  title: string
  heroImageUrl: string | null
  mobileHeroImageUrl: string | null
  heroFocalPoint: string | null
  blocks: MerchandisingBlock[]
  seoTitle?: string | null
  seoDescription?: string | null
  ogImageUrl?: string | null
}

/**
 * Loads ONLY status = 'published' CMS page configuration for public storefront rendering.
 * Draft, in_review, scheduled, and archived pages never leak to the public storefront.
 */
export async function getPublishedMerchandisingPage(
  slug: string
): Promise<PublishedStorefrontPageOverride | null> {
  if (!isSupabaseConfigured()) return null

  const supabase = await createSupabaseServerClient()
  if (!supabase) return null

  try {
    const [{ data: page, error }, { data: seo }] = await Promise.all([
      supabase
        .from('cms_pages')
        .select('slug, title, hero_image_url, mobile_hero_image_url, hero_focal_point, blocks_json, status')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle(),
      supabase
        .from('seo_metadata')
        .select('meta_title, meta_description, og_image_url')
        .eq('entity_type', 'page')
        .eq('entity_id', slug)
        .maybeSingle(),
    ])

    if (error || !page) return null

    return {
      slug: page.slug,
      title: page.title,
      heroImageUrl: page.hero_image_url ?? null,
      mobileHeroImageUrl: (page as any).mobile_hero_image_url ?? null,
      heroFocalPoint: (page as any).hero_focal_point ?? null,
      blocks: Array.isArray(page.blocks_json) ? (page.blocks_json as MerchandisingBlock[]) : [],
      seoTitle: seo?.meta_title ?? null,
      seoDescription: seo?.meta_description ?? null,
      ogImageUrl: seo?.og_image_url ?? null,
    }
  } catch {
    return null
  }
}

export async function getPublishedStorefrontCollections(): Promise<
  {
    id: string
    slug: string
    publicTitle: string
    description: string
    heroImageUrl: string | null
    mobileHeroImageUrl: string | null
    productSlugs: string[]
  }[]
> {
  if (!isSupabaseConfigured()) return []
  const supabase = await createSupabaseServerClient()
  if (!supabase) return []

  try {
    const nowIso = new Date().toISOString()
    const { data, error } = await supabase
      .from('storefront_collections')
      .select(
        'id, slug, public_title, description, hero_image_url, mobile_hero_image_url, starts_at, ends_at, storefront_collection_products(product_slug, display_order)'
      )
      .eq('status', 'published')
      .order('display_order', { ascending: true })

    if (error || !data) return []

    return data
      .filter((c: any) => {
        if (c.starts_at && c.starts_at > nowIso) return false
        if (c.ends_at && c.ends_at < nowIso) return false
        return true
      })
      .map((c: any) => ({
        id: c.id,
        slug: c.slug,
        publicTitle: c.public_title,
        description: c.description ?? '',
        heroImageUrl: c.hero_image_url ?? null,
        mobileHeroImageUrl: c.mobile_hero_image_url ?? null,
        productSlugs: ((c.storefront_collection_products as any[]) ?? [])
          .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
          .map((p) => p.product_slug),
      }))
  } catch {
    return []
  }
}
