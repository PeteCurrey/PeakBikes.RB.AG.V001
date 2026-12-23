import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/config/site'

/** Test addresses are kept out of search by a noindex header, which only works if they may be read. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/account', '/checkout', '/api/', '/login', '/workshop/job/'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
