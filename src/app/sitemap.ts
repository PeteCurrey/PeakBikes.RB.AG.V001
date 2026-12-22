import type { MetadataRoute } from 'next'
import { LEGAL_POLICIES } from '@/lib/legal/legal-content-registry'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://peakbikes.co.uk'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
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
    '/clothing',
    '/helmets',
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
    '/legal',
  ]
  const policyRoutes = Object.keys(LEGAL_POLICIES).map((slug) => `/legal/${slug}`)

  return [...routes, ...policyRoutes].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route.startsWith('/legal/') ? 0.5 : 0.8,
  }))
}
