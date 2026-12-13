import type { MetadataRoute } from 'next'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://peakbikes.co.uk'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/bikes', '/components', '/clothing', '/helmets', '/brands']
  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'weekly' : 'daily',
    priority: route === '' ? 1 : 0.8,
  }))
}
