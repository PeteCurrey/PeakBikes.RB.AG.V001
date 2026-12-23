import type { Metadata } from 'next'
import { listMetadata, ShopList } from '@/components/shop/ShopList'
import { shopSection } from '@/config/shop'
import { CategoryLandingView } from '@/components/editorial/CategoryLandingView'
import { pickFeatured } from '@/lib/storefront/featured'
import { BIKE_CATEGORIES, isBikeCategorySlug } from '@/data/bikes-editorial'
import { searchCatalogue } from '@/lib/storefront/catalogue'
import type { RawParams } from '@/lib/storefront/list-query'
import { getPublishedMerchandisingPage } from '@/lib/storefront/merchandising'

const SUBCAT_SEO: Record<string, { title: string; description: string }> = {
  'full-suspension': {
    title: 'Full Suspension Mountain Bikes | Enduro & Trail | Peak Bikes',
    description:
      'Full suspension mountain bikes for rough and steep trails, with sizing advice.',
  },
  hardtail: {
    title: 'Hardtail Mountain Bikes | Peak Bikes',
    description:
      'Hardtail mountain bikes for trail riding, with sizing advice.',
  },
  downhill: {
    title: 'Downhill Mountain Bikes | Peak Bikes',
    description:
      'Downhill mountain bikes for bike parks and uplift days.',
  },
  'dirt-jump': {
    title: 'Dirt Jump & Pumptrack Bikes | Peak Bikes',
    description:
      'Dirt jump bikes for pumptracks, skateparks and jumps.',
  },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subcat: string }>
}): Promise<Metadata> {
  const { subcat } = await params

  if (isBikeCategorySlug(subcat)) {
    const cfg = BIKE_CATEGORIES[subcat]
    return {
      title: cfg.seo.title,
      description: cfg.seo.description,
      alternates: { canonical: cfg.seo.canonical },
      openGraph: {
        title: cfg.seo.title,
        description: cfg.seo.description,
        url: cfg.seo.canonical,
        type: 'website',
      },
    }
  }

  return { ...listMetadata(`/bikes/${subcat}`), ...SUBCAT_SEO[subcat] }
}

export default async function BikesSubcatPage({
  params,
  searchParams,
}: {
  params: Promise<{ subcat: string }>
  searchParams: Promise<RawParams>
}) {
  const { subcat } = await params

  if (isBikeCategorySlug(subcat)) {
    const cfg = BIKE_CATEGORIES[subcat]
    const section = shopSection(`/bikes/${subcat}`)!
    const [cmsOverride, found] = await Promise.all([
      getPublishedMerchandisingPage(`bikes-${subcat}`),
      searchCatalogue({ types: section.types, kinds: section.kinds, limit: 8 }),
    ])
    const bikes = await pickFeatured(found.products, cmsOverride)
    const breadcrumbJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
        { '@type': 'ListItem', position: 2, name: 'Bikes', item: '/bikes' },
        { '@type': 'ListItem', position: 3, name: cfg.name, item: `/bikes/${subcat}` },
      ],
    }

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
        <CategoryLandingView slug={subcat} cmsOverride={cmsOverride} bikes={bikes} total={found.total} />
      </>
    )
  }

  return <ShopList path={`/bikes/${subcat}`} searchParams={searchParams} />
}
