import { CONTACT_EMAIL, CONTACT_PHONE, SOCIAL_LINKS, TRADING_NAME, WORKSHOP_ADDRESS } from '../../config/facts.ts'
import { absoluteUrl, SITE_URL } from '../../config/site.ts'
import type { Supply } from './availability'

/** Facts for search engines. Everything here is also visible on the page, and nothing is guessed. */

const SHOP_ID = `${SITE_URL}/#shop`

export interface OpeningHours {
  weekday: number
  opens: string
  closes: string
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const dayName = (weekday: number) => DAYS[weekday]

export function shopJsonLd(hours: OpeningHours[] = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BikeStore',
    '@id': SHOP_ID,
    name: TRADING_NAME,
    url: SITE_URL,
    logo: absoluteUrl('/peak-bikes-logo.png'),
    address: {
      '@type': 'PostalAddress',
      streetAddress: WORKSHOP_ADDRESS.street,
      addressLocality: WORKSHOP_ADDRESS.city,
      postalCode: WORKSHOP_ADDRESS.postcode,
      addressCountry: 'GB',
    },
    ...(CONTACT_PHONE ? { telephone: CONTACT_PHONE } : {}),
    ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL } : {}),
    ...(SOCIAL_LINKS.length > 0 ? { sameAs: SOCIAL_LINKS.map((link) => link.url) } : {}),
    ...(hours.length > 0
      ? { openingHoursSpecification: hours.map((day) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[day.weekday], opens: day.opens, closes: day.closes })) }
      : {}),
  }
}

export function webSiteJsonLd() {
  return {
    '@context': 'https://schema.org', '@type': 'WebSite', name: TRADING_NAME, url: SITE_URL, publisher: { '@id': SHOP_ID },
    potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
  }
}

export function breadcrumbJsonLd(items: { label: string; href?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    // The last item is the page itself, which needs no address
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.label, ...(item.href ? { item: absoluteUrl(item.href) } : {}) })),
  }
}

const SUPPLY: Record<Supply, string | null> = {
  stock: 'https://schema.org/InStock',
  supplier: 'https://schema.org/BackOrder',
  // We cannot say, so we do not
  unconfirmed: null,
  none: 'https://schema.org/OutOfStock',
}

export function buildProductJsonLd(product: {
  name: string
  slug: string
  description?: string | null
  images?: string[]
  brand?: string | null
  supply: Supply
  variants: { sku: string; price: number; supply: Supply }[]
  price: number
  /** Approved reviews from people who bought it. Nothing else may be passed. */
  reviews?: { author: string; rating: number; body: string; date: string }[]
}) {
  const url = absoluteUrl(`/products/${product.slug}`)
  const prices = product.variants.length > 0 ? product.variants.map((variant) => variant.price) : [product.price]
  const [low, high] = [Math.min(...prices), Math.max(...prices)]
  const availability = SUPPLY[product.supply]
  const shared = { url, priceCurrency: 'GBP', ...(availability ? { availability } : {}), itemCondition: 'https://schema.org/NewCondition', seller: { '@id': SHOP_ID } }
  const reviews = product.reviews ?? []
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url,
    ...(product.description ? { description: product.description } : {}),
    ...(product.images?.length ? { image: product.images.map(absoluteUrl) } : {}),
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
    ...(product.variants.length === 1 ? { sku: product.variants[0].sku } : {}),
    offers: low === high
      ? { '@type': 'Offer', price: low.toFixed(2), ...shared }
      : { '@type': 'AggregateOffer', lowPrice: low.toFixed(2), highPrice: high.toFixed(2), offerCount: product.variants.length, ...shared },
    ...(reviews.length > 0
      ? {
          aggregateRating: { '@type': 'AggregateRating', ratingValue: (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1), reviewCount: reviews.length },
          review: reviews.slice(0, 5).map((review) => ({
            '@type': 'Review', author: { '@type': 'Person', name: review.author }, reviewRating: { '@type': 'Rating', ratingValue: review.rating }, reviewBody: review.body, datePublished: review.date.slice(0, 10),
          })),
        }
      : {}),
  }
}

export function serviceJsonLd(service: { name: string; summary: string; path: string; priceGbp: number; isFrom: boolean; area?: string[] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.summary,
    url: absoluteUrl(service.path),
    provider: { '@id': SHOP_ID },
    areaServed: service.area ?? [WORKSHOP_ADDRESS.city],
    offers: {
      '@type': 'Offer', priceCurrency: 'GBP', url: absoluteUrl(service.path),
      ...(service.isFrom ? { priceSpecification: { '@type': 'PriceSpecification', minPrice: service.priceGbp.toFixed(2), priceCurrency: 'GBP' } } : { price: service.priceGbp.toFixed(2) }),
    },
  }
}
