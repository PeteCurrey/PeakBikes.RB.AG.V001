import type { Metadata } from 'next'
import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'
import { CategoryLandingView } from '@/components/editorial/CategoryLandingView'
import { BIKE_CATEGORIES, isBikeCategorySlug } from '@/data/bikes-editorial'
import { getPublishedMerchandisingPage } from '@/lib/storefront/merchandising'

const SUBCAT_SEO: Record<string, { title: string; description: string }> = {
  'full-suspension': {
    title: 'Full Suspension Mountain Bikes | Enduro & Trail | Peak Bikes',
    description:
      'Shop 160mm–200mm full suspension mountain bikes built with Fox Factory and RockShox suspension, inspected by Cytech mechanics.',
  },
  hardtail: {
    title: 'Hardtail Mountain Bikes | 140mm Trail | Peak Bikes',
    description:
      'Explore responsive 140mm trail hardtail mountain bikes engineered for UK singletrack efficiency and durability.',
  },
  downhill: {
    title: 'Downhill & Gravity Bikes | 200mm Dual-Crown | Peak Bikes',
    description:
      'Shop 200mm World Cup-inspired downhill mountain bikes built for bike parks, uplifts, and steep gravity terrain.',
  },
  'dirt-jump': {
    title: 'Dirt Jump & Pumptrack Bikes | 26" Alloy | Peak Bikes',
    description:
      'Browse 26-inch dirt jump and slopestyle bikes engineered for pumptracks, skateparks, and big-line trails.',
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

  const subMeta = SUBCAT_SEO[subcat]
  const fallbackTitle = `${subcat.replace(/-/g, ' ')} Bikes | Peak Bikes`
  return {
    title: subMeta?.title ?? fallbackTitle,
    description:
      subMeta?.description ??
      'Browse Peak Bikes builds by discipline, wheel size, suspension travel, and live UK stock.',
    alternates: { canonical: `/bikes/${subcat}` },
  }
}

export default async function BikesSubcatPage({
  params,
}: {
  params: Promise<{ subcat: string }>
}) {
  const { subcat } = await params

  if (isBikeCategorySlug(subcat)) {
    const cfg = BIKE_CATEGORIES[subcat]
    const cmsOverride = await getPublishedMerchandisingPage(`bikes-${subcat}`)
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
        <CategoryLandingView slug={subcat} cmsOverride={cmsOverride} />
      </>
    )
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-av-canvas" />}>
      <PlpPage />
    </Suspense>
  )
}
