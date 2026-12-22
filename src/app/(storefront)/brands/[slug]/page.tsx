import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublishedBrand } from '@/lib/brands/ecosystem'
import { getPublishedMerchandisingPage } from '@/lib/storefront/merchandising'
import { BrandHubView } from '@/components/brands/BrandHubView'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://peakbikes.co.uk'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const brand = getPublishedBrand(slug)
  if (!brand) {
    return {
      title: 'Brand Not Found | Peak Bikes',
      robots: { index: false, follow: false },
    }
  }
  const cms = await getPublishedMerchandisingPage(`brands-${brand.slug}`)
  const title = cms?.seoTitle || brand.seo.title
  const description = cms?.seoDescription || brand.seo.description
  const ogImage = cms?.ogImageUrl || `${BASE_URL}${brand.heroImage}`
  const canonical = `${BASE_URL}/brands/${brand.slug}`
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      images: [{ url: ogImage, alt: brand.heroAlt }],
      type: 'website',
    },
  }
}

export default async function BrandHubPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const baseBrand = getPublishedBrand(slug)
  if (!baseBrand) notFound()

  const cms = await getPublishedMerchandisingPage(`brands-${baseBrand.slug}`)
  const brand = cms
    ? {
        ...baseBrand,
        heroImage: cms.heroImageUrl || baseBrand.heroImage,
        headline: cms.blocks?.[0]?.heading || baseBrand.headline,
        intro: cms.blocks?.[0]?.body || baseBrand.intro,
      }
    : baseBrand

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Brand',
      name: brand.name,
      description: brand.intro,
      logo: `${BASE_URL}${brand.logoDark}`,
      url: `${BASE_URL}/brands/${brand.slug}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
        { '@type': 'ListItem', position: 2, name: 'Brands', item: `${BASE_URL}/brands` },
        { '@type': 'ListItem', position: 3, name: brand.name, item: `${BASE_URL}/brands/${brand.slug}` },
      ],
    },
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BrandHubView brand={brand} />
    </>
  )
}
