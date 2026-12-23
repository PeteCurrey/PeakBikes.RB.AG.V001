import type { MetadataRoute } from 'next'
import { isMobileServiceLive } from '@/config/facts'
import { absoluteUrl } from '@/config/site'
import { ALL_SECTIONS } from '@/config/shop'
import { getIndexableBrandSlugsForSitemap } from '@/lib/brands/catalogue-brands'
import { LEGAL_POLICIES } from '@/lib/legal/legal-content-registry'
import { getWorkshopServices } from '@/lib/services/catalog'
import { servicePages } from '@/lib/services/pages'
import { getCatalogueCounts, getPublishedProductPages, searchCatalogue } from '@/lib/storefront/catalogue'
import { INFO_PAGES } from '@/views/InfoPage'

export const revalidate = 3600

const ALWAYS = [
  '/', '/builder', '/brands', '/services', '/services/plans', '/services/repairs', '/services/workshop-booking', '/mobile-bike-shop', '/legal',
  '/brands/alkota', '/brands/alkota/project-01', '/brands/alkota/project-01/engineering', '/brands/alkota/project-01/components', '/brands/alkota/journal',
]
const MOBILE = ['services', 'service-plans', 'areas', 'how-it-works', 'book', 'faq'].map((page) => `/mobile-bike-shop/${page}`)

/** Only pages that search engines may list: no empty sections, and no brand page that is marked noindex. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [brands, counts, offers, products, services] = await Promise.all([
    getIndexableBrandSlugsForSitemap(), getCatalogueCounts(), searchCatalogue({ sale: true, limit: 1 }), getPublishedProductPages(), getWorkshopServices(),
  ])
  const sections = ALL_SECTIONS.filter((section) =>
    section.path === '/sale'
      ? offers.total > 0
      : counts.some((row) => (!section.types || section.types.includes(row.product_type as any)) && (!section.kinds || section.kinds.includes(row.subtype ?? ''))))
  const pages = [
    ...ALWAYS,
    ...(isMobileServiceLive() ? MOBILE : []),
    ...servicePages(services ?? []).map((page) => page.path),
    ...sections.map((section) => section.path),
    ...brands.map((slug) => `/brands/${slug}`),
    ...Object.keys(INFO_PAGES).map((slug) => `/info/${slug}`),
    ...Object.keys(LEGAL_POLICIES).map((slug) => `/legal/${slug}`),
  ]
  return [
    ...[...new Set(pages)].map((path) => ({ url: absoluteUrl(path) })),
    ...products.map((product) => ({ url: absoluteUrl(`/products/${product.slug}`), lastModified: product.updatedAt })),
  ]
}
