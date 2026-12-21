import { z } from 'zod'

export const CMS_PAGE_TYPES = ['standard', 'landing', 'blog', 'homepage_section'] as const
export const CMS_STATUSES = ['draft', 'scheduled', 'published', 'archived'] as const

export const CMS_BLOCK_TYPES = [
  'hero_banner',
  'featured_categories',
  'featured_brands',
  'promo_lockup',
  'featured_products',
  'rich_text',
] as const

export type CmsBlockType = (typeof CMS_BLOCK_TYPES)[number]

export const cmsBlockSchema = z.object({
  id: z.string().min(1),
  type: z.enum(CMS_BLOCK_TYPES),
  heading: z.string().trim().max(200).optional(),
  subheading: z.string().trim().max(400).optional(),
  body: z.string().optional(),
  imageUrl: z.string().trim().optional(),
  ctaText: z.string().trim().max(80).optional(),
  ctaUrl: z.string().trim().max(300).optional(),
  items: z.array(z.string()).optional(),
})

export const cmsPageSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  pageType: z.enum(CMS_PAGE_TYPES).default('standard'),
  title: z.string().trim().min(2).max(200),
  excerpt: z.string().trim().max(500).nullable().optional(),
  contentJson: z.record(z.string(), z.unknown()).default({}),
  blocksJson: z.array(cmsBlockSchema).default([]),
  heroImageUrl: z.string().trim().nullable().optional(),
  status: z.enum(CMS_STATUSES).default('draft'),
  scheduledPublishAt: z.string().nullable().optional(),
})

export const seoMetadataSchema = z.object({
  entityType: z.enum(['product', 'category', 'brand', 'page', 'global']),
  entityId: z.string().trim().min(1),
  metaTitle: z.string().trim().max(70).nullable().optional(),
  metaDescription: z.string().trim().max(165).nullable().optional(),
  canonicalUrl: z.string().trim().nullable().optional(),
  ogImageUrl: z.string().trim().nullable().optional(),
  robotsIndex: z.boolean().default(true),
  robotsFollow: z.boolean().default(true),
  schemaJson: z.record(z.string(), z.unknown()).default({}),
})

export const redirectSchema = z.object({
  sourcePath: z
    .string()
    .trim()
    .min(1)
    .refine((p) => p.startsWith('/'), 'Source path must start with /'),
  targetPath: z
    .string()
    .trim()
    .min(1)
    .refine((p) => p.startsWith('/') || p.startsWith('https://'), 'Target must be relative / or https://'),
  statusCode: z.coerce.number().int().refine((c) => c === 301 || c === 302).default(301),
})

/**
 * Prevents stored XSS in CMS rich text / HTML content.
 */
export function sanitizeHtmlContent(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '')
}

/**
 * Detects self-redirects and multi-hop redirect loops.
 */
export function detectRedirectLoop(
  newRule: { sourcePath: string; targetPath: string },
  existingRules: { sourcePath: string; targetPath: string }[]
): boolean {
  const src = newRule.sourcePath.trim()
  const tgt = newRule.targetPath.trim()
  if (src === tgt) return true

  const map = new Map<string, string>()
  for (const r of existingRules) {
    map.set(r.sourcePath.trim(), r.targetPath.trim())
  }
  map.set(src, tgt)

  let curr: string | undefined = tgt
  const visited = new Set<string>([src])
  while (curr) {
    if (visited.has(curr)) return true
    visited.add(curr)
    curr = map.get(curr)
  }
  return false
}

export function detectDuplicateMetadata(
  rows: { entityType: string; entityId: string; metaTitle?: string | null; metaDescription?: string | null }[]
): { duplicateTitles: string[]; duplicateDescriptions: string[] } {
  const titleMap = new Map<string, number>()
  const descMap = new Map<string, number>()

  for (const r of rows) {
    const t = (r.metaTitle ?? '').trim().toLowerCase()
    const d = (r.metaDescription ?? '').trim().toLowerCase()
    if (t) titleMap.set(t, (titleMap.get(t) ?? 0) + 1)
    if (d) descMap.set(d, (descMap.get(d) ?? 0) + 1)
  }

  return {
    duplicateTitles: Array.from(titleMap.entries())
      .filter(([, count]) => count > 1)
      .map(([t]) => t),
    duplicateDescriptions: Array.from(descMap.entries())
      .filter(([, count]) => count > 1)
      .map(([d]) => d),
  }
}

export function evaluateSeoHealth(input: {
  metaTitle?: string | null
  metaDescription?: string | null
  canonicalUrl?: string | null
}): { score: number; issues: string[] } {
  const issues: string[] = []
  let score = 100

  const titleLen = (input.metaTitle ?? '').trim().length
  if (titleLen === 0) {
    issues.push('Missing meta title')
    score -= 35
  } else if (titleLen < 20 || titleLen > 65) {
    issues.push('Meta title length outside 20–65 chars')
    score -= 15
  }

  const descLen = (input.metaDescription ?? '').trim().length
  if (descLen === 0) {
    issues.push('Missing meta description')
    score -= 35
  } else if (descLen < 70 || descLen > 160) {
    issues.push('Meta description length outside 70–160 chars')
    score -= 15
  }

  if (!input.canonicalUrl) {
    issues.push('No explicit canonical URL set')
    score -= 10
  }

  return { score: Math.max(0, score), issues }
}

export function buildProductJsonLd(product: {
  name: string
  slug: string
  description?: string | null
  image?: string | null
  brand?: string | null
  price: number
  inStock: boolean
  rating?: number | null
  reviewsCount?: number | null
  baseUrl?: string
}) {
  const baseUrl = product.baseUrl ?? 'https://peakbikes.co.uk'
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description ?? undefined,
    image: product.image ? [product.image] : undefined,
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/products/${product.slug}`,
      priceCurrency: 'GBP',
      price: Number(product.price).toFixed(2),
      availability: product.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  }

  if (product.rating && product.reviewsCount && product.reviewsCount > 0) {
    ld.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: product.reviewsCount,
    }
  }

  return ld
}

export function buildOrganizationJsonLd(baseUrl = 'https://peakbikes.co.uk') {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Peak Bikes',
    url: baseUrl,
    logo: `${baseUrl}/peak-bikes-logo.png`,
  }
}

export function buildWebSiteJsonLd(baseUrl = 'https://peakbikes.co.uk') {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Peak Bikes',
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/bikes?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export function buildBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

export function buildArticleJsonLd(article: {
  title: string
  slug: string
  excerpt?: string | null
  imageUrl?: string | null
  publishedAt?: string | null
  baseUrl?: string
}) {
  const baseUrl = article.baseUrl ?? 'https://peakbikes.co.uk'
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt ?? undefined,
    image: article.imageUrl ? [article.imageUrl] : undefined,
    datePublished: article.publishedAt ?? undefined,
    mainEntityOfPage: `${baseUrl}/info/${article.slug}`,
  }
}
