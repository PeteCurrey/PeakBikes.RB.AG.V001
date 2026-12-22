import { z } from 'zod'
import { BIKE_CATEGORIES, BIKE_CATEGORY_ORDER } from '../../data/bikes-editorial.ts'

export const MERCHANDISING_STATUSES = [
  'draft',
  'in_review',
  'scheduled',
  'published',
  'archived',
] as const

export type MerchandisingStatus = (typeof MERCHANDISING_STATUSES)[number]

export const MERCHANDISING_BLOCK_TYPES = [
  'cinematic_hero',
  'editorial_image_text',
  'category_discovery_grid',
  'featured_product_showcase',
  'featured_brand_collection',
  'riding_discipline_discovery',
  'promotional_banner',
  'editorial_article_collection',
  'buying_guide',
  'final_cta',
] as const

export type MerchandisingBlockType = (typeof MERCHANDISING_BLOCK_TYPES)[number]

export const BLOCK_TYPE_LABELS: Record<MerchandisingBlockType, { label: string; description: string }> = {
  cinematic_hero: {
    label: 'Cinematic Hero',
    description: 'Full-width desktop & mobile hero media, headline, supporting copy, and primary/secondary CTAs.',
  },
  editorial_image_text: {
    label: 'Editorial Image & Text',
    description: 'Asymmetric editorial story block with image positioning, eyebrow, heading, and body copy.',
  },
  category_discovery_grid: {
    label: 'Category Discovery Grid',
    description: 'Large-format category or subcategory navigation tiles with imagery and concise copy.',
  },
  featured_product_showcase: {
    label: 'Featured Product Showcase',
    description: 'Editorial showcase of selected live-catalogue products (pricing/stock remain authoritative).',
  },
  featured_brand_collection: {
    label: 'Featured Brand Collection',
    description: 'Curated partner brand grid linked to the brand directory.',
  },
  riding_discipline_discovery: {
    label: 'Riding Discipline Discovery',
    description: 'Image-led discovery by riding style and terrain.',
  },
  promotional_banner: {
    label: 'Promotional Banner',
    description: 'High-contrast seasonal or workshop callout banner.',
  },
  editorial_article_collection: {
    label: 'Editorial Article Collection',
    description: 'Published buying guides, workshop standards, and technical resources.',
  },
  buying_guide: {
    label: 'Buying Guide',
    description: 'Structured 4-pillar technical buying guidance.',
  },
  final_cta: {
    label: 'Final CTA',
    description: 'Concluding shopping destination CTA routing to catalogue or workshop advice.',
  },
}

export const MANAGED_STOREFRONT_PAGES = [
  {
    slug: 'home',
    routePath: '/',
    title: 'Main Homepage',
    pageType: 'homepage_section' as const,
    categorySlug: null,
  },
  {
    slug: 'bikes',
    routePath: '/bikes',
    title: 'Shop Bikes Editorial Hub',
    pageType: 'landing' as const,
    categorySlug: null,
  },
  {
    slug: 'bikes-mountain',
    routePath: '/bikes/mountain',
    title: 'Mountain Bikes',
    pageType: 'landing' as const,
    categorySlug: 'mountain' as const,
  },
  {
    slug: 'bikes-road',
    routePath: '/bikes/road',
    title: 'Road Bikes',
    pageType: 'landing' as const,
    categorySlug: 'road' as const,
  },
  {
    slug: 'bikes-gravel',
    routePath: '/bikes/gravel',
    title: 'Gravel Bikes',
    pageType: 'landing' as const,
    categorySlug: 'gravel' as const,
  },
  {
    slug: 'bikes-electric',
    routePath: '/bikes/electric',
    title: 'Electric Bikes',
    pageType: 'landing' as const,
    categorySlug: 'electric' as const,
  },
  {
    slug: 'bikes-kids',
    routePath: '/bikes/kids',
    title: "Kids' Bikes",
    pageType: 'landing' as const,
    categorySlug: 'kids' as const,
  },
  {
    slug: 'brands-alkota',
    routePath: '/brands/alkota',
    title: 'ALKOTA Brand Hub',
    pageType: 'landing' as const,
    categorySlug: null,
  },
  {
    slug: 'brands-alkota-project-01',
    routePath: '/brands/alkota/project-01',
    title: 'ALKOTA Project 01 Flagship',
    pageType: 'landing' as const,
    categorySlug: null,
  },
  {
    slug: 'brands-alkota-project-01-engineering',
    routePath: '/brands/alkota/project-01/engineering',
    title: 'ALKOTA Project 01 Engineering',
    pageType: 'landing' as const,
    categorySlug: null,
  },
  {
    slug: 'brands-alkota-project-01-components',
    routePath: '/brands/alkota/project-01/components',
    title: 'ALKOTA Project 01 Components',
    pageType: 'landing' as const,
    categorySlug: null,
  },
  {
    slug: 'brands-alkota-journal',
    routePath: '/brands/alkota/journal',
    title: 'ALKOTA Development Journal',
    pageType: 'landing' as const,
    categorySlug: null,
  },
] as const

export const merchandisingBlockSchema = z.object({
  id: z.string().min(1).max(80),
  type: z.enum(MERCHANDISING_BLOCK_TYPES),
  visible: z.boolean().default(true),
  eyebrow: z.string().trim().max(120).optional(),
  heading: z.string().trim().max(200).optional(),
  subheading: z.string().trim().max(400).optional(),
  body: z.string().max(4000).optional(),
  desktopImageUrl: z.string().trim().max(1000).optional(),
  mobileImageUrl: z.string().trim().max(1000).optional(),
  videoUrl: z.string().trim().max(1000).optional(),
  focalPoint: z.string().trim().max(40).default('center center'),
  textAlignment: z.enum(['left', 'center']).default('left'),
  overlayTreatment: z.enum(['dark-gradient', 'scrim-heavy', 'subtle', 'none']).default('dark-gradient'),
  backgroundTreatment: z.enum(['canvas', 'abyss', 'panel']).default('canvas'),
  ctaText: z.string().trim().max(80).optional(),
  ctaUrl: z.string().trim().max(300).optional(),
  secondaryCtaText: z.string().trim().max(80).optional(),
  secondaryCtaUrl: z.string().trim().max(300).optional(),
  productSlugs: z.array(z.string().trim().min(1)).max(12).optional(),
  brandSlugs: z.array(z.string().trim().min(1)).max(16).optional(),
  categorySlugs: z.array(z.string().trim().min(1)).max(12).optional(),
  collectionSlug: z.string().trim().max(120).optional(),
})

export type MerchandisingBlock = z.infer<typeof merchandisingBlockSchema>

export const merchandisingPageInputSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  routePath: z.string().trim().min(1).max(200).optional(),
  pageType: z.enum(['standard', 'landing', 'blog', 'homepage_section']).default('landing'),
  title: z.string().trim().min(2).max(200),
  excerpt: z.string().trim().max(500).nullable().optional(),
  heroImageUrl: z.string().trim().max(1000).nullable().optional(),
  mobileHeroImageUrl: z.string().trim().max(1000).nullable().optional(),
  heroFocalPoint: z.string().trim().max(40).default('center center'),
  heroOverlay: z.enum(['dark-gradient', 'scrim-heavy', 'subtle', 'none']).default('dark-gradient'),
  blocksJson: z.array(merchandisingBlockSchema).max(25).default([]),
  contentJson: z.record(z.string(), z.unknown()).default({}),
  status: z.enum(MERCHANDISING_STATUSES).default('draft'),
  scheduledPublishAt: z.string().nullable().optional(),
  changeSummary: z.string().trim().max(300).optional(),
  expectedRowVersion: z.number().int().min(0).optional(),
})

export const collectionInputSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  internalName: z.string().trim().min(2).max(160),
  publicTitle: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).default(''),
  heroImageUrl: z.string().trim().max(1000).nullable().optional(),
  mobileHeroImageUrl: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(MERCHANDISING_STATUSES).default('draft'),
  displayOrder: z.number().int().min(0).max(999).default(0),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  scheduledPublishAt: z.string().nullable().optional(),
  seoTitle: z.string().trim().max(70).nullable().optional(),
  seoDescription: z.string().trim().max(165).nullable().optional(),
  ogImageUrl: z.string().trim().max(1000).nullable().optional(),
  productSlugs: z.array(z.string().trim().min(1)).max(50).default([]),
})

export const merchandisingConfigSchema = z.object({
  featuredProductSlugs: z.array(z.string().trim().min(1)).max(24).default([]),
  newArrivalSlugs: z.array(z.string().trim().min(1)).max(24).default([]),
  featuredBrandSlugs: z.array(z.string().trim().min(1)).max(24).default([]),
  campaignPriorityCollectionSlug: z.string().trim().max(120).nullable().optional(),
})

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/svg+xml',
] as const

export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm'] as const

export const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024 // 8 MB
export const MAX_VIDEO_SIZE_BYTES = 40 * 1024 * 1024 // 40 MB

export function validateMediaUpload(params: {
  mimeType: string
  sizeBytes: number
}): { ok: true; mediaType: 'image' | 'video' } | { ok: false; error: string } {
  const mime = params.mimeType.toLowerCase()
  if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
    if (params.sizeBytes > MAX_IMAGE_SIZE_BYTES) {
      return { ok: false, error: 'Image file size exceeds the 8 MB limit.' }
    }
    return { ok: true, mediaType: 'image' }
  }
  if ((ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(mime)) {
    if (params.sizeBytes > MAX_VIDEO_SIZE_BYTES) {
      return { ok: false, error: 'Video file size exceeds the 40 MB limit.' }
    }
    return { ok: true, mediaType: 'video' }
  }
  return {
    ok: false,
    error: 'Unsupported media type. Allowed: JPEG, PNG, WebP, AVIF, SVG, MP4, WebM.',
  }
}

export function stripUnsafeMarkup(value?: string | null): string {
  if (!value) return ''
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '')
}

export function buildDefaultBlocksForManagedPage(slug: string): {
  title: string
  routePath: string
  heroImageUrl: string
  blocks: MerchandisingBlock[]
} {
  if (slug === 'home') {
    return {
      title: 'Main Homepage',
      routePath: '/',
      heroImageUrl: '/peak-bikes-hero.png',
      blocks: [
        {
          id: 'home-hero',
          type: 'cinematic_hero',
          visible: true,
          eyebrow: 'New Season 2027',
          heading: 'Ride Further. Go Harder.',
          subheading: 'Precision mountain bikes, electric builds, and workshop-prepared cycling gear.',
          desktopImageUrl: '/peak-bikes-hero.png',
          mobileImageUrl: '/peak-bikes-hero.png',
          focalPoint: 'center center',
          textAlignment: 'left',
          overlayTreatment: 'dark-gradient',
          backgroundTreatment: 'canvas',
          ctaText: 'Explore Bikes',
          ctaUrl: '/bikes',
        },
        {
          id: 'home-featured-bikes',
          type: 'featured_product_showcase',
          visible: true,
          eyebrow: 'Best Sellers',
          heading: 'Workshop-Prepared Flagship Builds',
          focalPoint: 'center center',
          textAlignment: 'left',
          overlayTreatment: 'dark-gradient',
          backgroundTreatment: 'canvas',
          productSlugs: ['enduro-carbon-pro-29', 'summit-drive-e-mtb', 'trail-scout-hardtail-29'],
          ctaText: 'Shop All Bikes',
          ctaUrl: '/bikes/all',
        },
      ],
    }
  }

  if (slug === 'bikes') {
    return {
      title: 'Shop Bikes Editorial Hub',
      routePath: '/bikes',
      heroImageUrl: '/peak-bikes-hero.png',
      blocks: [
        {
          id: 'bikes-hero',
          type: 'cinematic_hero',
          visible: true,
          eyebrow: 'Peak Bikes · Specialist Bicycle Retail',
          heading: 'FIND YOUR NEXT RIDE.',
          subheading:
            'From technical mountain trails to open-road adventures, discover the bikes built for the way you ride.',
          desktopImageUrl: '/peak-bikes-hero.png',
          mobileImageUrl: '/peak-bikes-hero.png',
          focalPoint: 'center center',
          textAlignment: 'left',
          overlayTreatment: 'dark-gradient',
          backgroundTreatment: 'canvas',
          ctaText: 'EXPLORE BIKES',
          ctaUrl: '#explore-categories',
          secondaryCtaText: 'Browse All Bikes',
          secondaryCtaUrl: '/bikes/all',
        },
        {
          id: 'bikes-categories',
          type: 'category_discovery_grid',
          visible: true,
          eyebrow: 'Explore by Category',
          heading: 'Five Destinations. One Standard.',
          focalPoint: 'center center',
          textAlignment: 'left',
          overlayTreatment: 'dark-gradient',
          backgroundTreatment: 'canvas',
          categorySlugs: [...BIKE_CATEGORY_ORDER],
        },
        {
          id: 'bikes-featured',
          type: 'featured_product_showcase',
          visible: true,
          eyebrow: 'Live Workshop Catalogue',
          heading: 'Featured Bikes',
          subheading:
            'Selected builds currently in stock and prepared to our 42-point Cytech Pre-Delivery Inspection standard.',
          focalPoint: 'center center',
          textAlignment: 'left',
          overlayTreatment: 'dark-gradient',
          backgroundTreatment: 'canvas',
          productSlugs: [
            'enduro-carbon-pro-29',
            'summit-drive-e-mtb',
            'gravity-dh-9-factory',
            'trail-scout-hardtail-29',
            'peak-junior-trail-24',
          ],
          ctaText: 'View All Bikes',
          ctaUrl: '/bikes/all',
        },
      ],
    }
  }

  const catSlug = slug.replace(/^bikes-/, '') as keyof typeof BIKE_CATEGORIES
  const cat = BIKE_CATEGORIES[catSlug] ?? BIKE_CATEGORIES.mountain
  return {
    title: cat.name,
    routePath: `/bikes/${cat.slug}`,
    heroImageUrl: cat.heroImage,
    blocks: [
      {
        id: `${slug}-hero`,
        type: 'cinematic_hero',
        visible: true,
        eyebrow: cat.heroEyebrow,
        heading: cat.heroHeadline,
        subheading: cat.heroCopy,
        desktopImageUrl: cat.heroImage,
        mobileImageUrl: cat.heroImage,
        focalPoint: 'center center',
        textAlignment: 'left',
        overlayTreatment: 'dark-gradient',
        backgroundTreatment: 'canvas',
        ctaText: cat.catalogueCta,
        ctaUrl: cat.catalogueHref,
        secondaryCtaText: 'Buying Guide',
        secondaryCtaUrl: '#buying-guide',
      },
      {
        id: `${slug}-editorial`,
        type: 'editorial_image_text',
        visible: true,
        eyebrow: cat.editorialIntro.eyebrow,
        heading: cat.editorialIntro.heading,
        subheading: cat.editorialIntro.lead,
        body: cat.editorialIntro.body,
        focalPoint: 'center center',
        textAlignment: 'left',
        overlayTreatment: 'dark-gradient',
        backgroundTreatment: 'canvas',
      },
      {
        id: `${slug}-featured`,
        type: 'featured_product_showcase',
        visible: true,
        eyebrow: `${cat.name} · Live Catalogue`,
        heading: `Featured ${cat.name}`,
        focalPoint: 'center center',
        textAlignment: 'left',
        overlayTreatment: 'dark-gradient',
        backgroundTreatment: 'canvas',
        productSlugs: [...cat.featuredSlugs],
        ctaText: cat.catalogueCta,
        ctaUrl: cat.catalogueHref,
      },
      {
        id: `${slug}-guide`,
        type: 'buying_guide',
        visible: true,
        eyebrow: cat.buyingGuide.eyebrow,
        heading: cat.buyingGuide.heading,
        subheading: cat.buyingGuide.intro,
        focalPoint: 'center center',
        textAlignment: 'left',
        overlayTreatment: 'dark-gradient',
        backgroundTreatment: 'abyss',
      },
    ],
  }
}

export function findMediaAssetUsages(
  assetUrl: string,
  pages: { slug: string; title: string; hero_image_url?: string | null; mobile_hero_image_url?: string | null; blocks_json?: any[] }[],
  collections: { slug: string; public_title: string; hero_image_url?: string | null; mobile_hero_image_url?: string | null }[]
): { kind: 'page' | 'collection'; slug: string; label: string }[] {
  const usages: { kind: 'page' | 'collection'; slug: string; label: string }[] = []
  for (const p of pages) {
    const inHero = p.hero_image_url === assetUrl || p.mobile_hero_image_url === assetUrl
    const inBlocks = Array.isArray(p.blocks_json)
      ? p.blocks_json.some(
          (b) => b?.desktopImageUrl === assetUrl || b?.mobileImageUrl === assetUrl || b?.videoUrl === assetUrl
        )
      : false
    if (inHero || inBlocks) {
      usages.push({ kind: 'page', slug: p.slug, label: p.title })
    }
  }
  for (const c of collections) {
    if (c.hero_image_url === assetUrl || c.mobile_hero_image_url === assetUrl) {
      usages.push({ kind: 'collection', slug: c.slug, label: c.public_title })
    }
  }
  return usages
}
