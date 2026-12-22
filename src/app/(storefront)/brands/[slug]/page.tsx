import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublishedBrand } from '@/lib/brands/ecosystem'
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
  const canonical = `${BASE_URL}/brands/${brand.slug}`
  return {
    title: brand.seo.title,
    description: brand.seo.description,
    alternates: { canonical },
    openGraph: {
      title: brand.seo.title,
      description: brand.seo.description,
      url: canonical,
      images: [{ url: `${BASE_URL}${brand.heroImage}`, alt: brand.heroAlt }],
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
  const brand = getPublishedBrand(slug)
  if (!brand) notFound()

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
