import type { MetadataRoute } from 'next'
import { LEGAL_POLICIES } from '@/lib/legal/legal-content-registry'
import { getIndexableBrandSlugsForSitemap } from '@/lib/brands/catalogue-brands'
import { getPublishedStorefrontBrands, getPublishedStorefrontProducts } from '@/lib/storefront/catalogue'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://peakbikes.co.uk'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    '',
    '/bikes',
    '/bikes/mountain',
    '/bikes/road',
    '/bikes/gravel',
    '/bikes/electric',
    '/bikes/kids',
    '/bikes/all',
    '/bikes/full-suspension',
    '/bikes/hardtail',
    '/bikes/downhill',
    '/bikes/dirt-jump',
    '/components',
    '/components/forks',
    '/components/shocks',
    '/components/groupsets',
    '/components/brakes',
    '/components/wheels',
    '/components/tyres',
    '/components/cockpit',
    '/components/pedals',
    '/clothing',
    '/clothing/jackets',
    '/clothing/shorts',
    '/clothing/jerseys',
    '/clothing/shoes',
    '/clothing/gloves',
    '/clothing/base-layers',
    '/clothing/pads',
    '/clothing/body-armour',
    '/helmets',
    '/helmets/full-face',
    '/helmets/trail',
    '/accessories',
    '/accessories/mudguards',
    '/accessories/tubeless',
    '/accessories/hydration',
    '/accessories/tools',
    '/accessories/lights',
    '/accessories/cleaning',
    '/accessories/goggles',
    '/sale',
    '/builder',
    '/brands',
    '/brands/alkota',
    '/brands/alkota/project-01',
    '/brands/alkota/project-01/engineering',
    '/brands/alkota/project-01/components',
    '/brands/alkota/journal',
    '/services',
    '/services/plans',
    '/services/repairs',
    '/services/workshop-booking',
    '/mobile-bike-shop',
    '/mobile-bike-shop/services',
    '/mobile-bike-shop/service-plans',
    '/mobile-bike-shop/areas',
    '/mobile-bike-shop/how-it-works',
    '/mobile-bike-shop/book',
    '/mobile-bike-shop/faq',
    '/info/finance',
    '/info/cycle-to-work',
    '/info/advice',
    '/info/help',
    '/info/delivery',
    '/info/returns',
    '/info/sizing',
    '/info/warranty',
    '/info/about',
    '/info/contact',
    '/legal',
  ]

  const policyRoutes = Object.keys(LEGAL_POLICIES).map((slug) => `/legal/${slug}`)

  const [indexableBrandSlugs, activeBrandsRes, prodRes] = await Promise.all([
    getIndexableBrandSlugsForSitemap(),
    getPublishedStorefrontBrands(),
    getPublishedStorefrontProducts(),
  ])

  const brandSlugs = Array.from(
    new Set([
      ...indexableBrandSlugs,
      ...activeBrandsRes.brands.map((b) => b.slug),
    ])
  )
  const brandRoutes = brandSlugs.map((slug) => `/brands/${slug}`)
  const productRoutes = prodRes.products.map((p) => `/products/${p.slug}`)

  const allRoutes = Array.from(
    new Set([...staticRoutes, ...policyRoutes, ...brandRoutes, ...productRoutes])
  )

  return allRoutes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route.startsWith('/legal/') ? 0.5 : 0.8,
  }))
}
