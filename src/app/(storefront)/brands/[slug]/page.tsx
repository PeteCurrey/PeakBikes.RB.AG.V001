import React from 'react'
import type { Metadata } from 'next'
import { SITE_URL } from '@/config/site'
import { notFound } from 'next/navigation'
import { getPublishedBrand } from '@/lib/brands/ecosystem'
import { getPublishedMerchandisingPage } from '@/lib/storefront/merchandising'
import { getPublishedCatalogueBrandPageData } from '@/lib/brands/catalogue-brands'
import { getPublishedStorefrontBrands, searchCatalogue } from '@/lib/storefront/catalogue'
import { JsonLd } from '@/components/seo/JsonLd'
import { BrandHubView } from '@/components/brands/BrandHubView'
import { ManufacturerBrandView } from '@/components/brands/ManufacturerBrandView'



/** Built when first asked for, then stored. */
export const generateStaticParams = () => []

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params

  // 1. Flagship Ecosystem Brand (ALKOTA)
  const ecosystemBrand = getPublishedBrand(slug)
  if (ecosystemBrand) {
    const cms = await getPublishedMerchandisingPage(`brands-${ecosystemBrand.slug}`)
    const title = cms?.seoTitle || ecosystemBrand.seo.title
    const description = cms?.seoDescription || ecosystemBrand.seo.description
    const ogImage = cms?.ogImageUrl || `${SITE_URL}${ecosystemBrand.heroImage}`
    const canonical = `${SITE_URL}/brands/${ecosystemBrand.slug}`
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        title,
        description,
        url: canonical,
        images: [{ url: ogImage, alt: ecosystemBrand.heroAlt }],
        type: 'website',
      },
    }
  }

  // 2. Supabase Manufacturer / House Brand (only when publication_status === 'published')
  const catBrand = await getPublishedCatalogueBrandPageData(slug)
  if (!catBrand) {
    return {
      title: 'Brand Not Found | Peak Bikes',
      robots: { index: false, follow: false },
    }
  }

  return {
    title: catBrand.seo.title,
    description: catBrand.seo.description,
    alternates: { canonical: catBrand.seo.canonicalUrl },
    robots: {
      index: catBrand.seo.robotsIndex,
      follow: catBrand.seo.robotsFollow,
    },
    openGraph: {
      title: catBrand.seo.title,
      description: catBrand.seo.description,
      url: catBrand.seo.canonicalUrl,
      images: catBrand.seo.ogImageUrl ? [{ url: catBrand.seo.ogImageUrl, alt: catBrand.heroAlt }] : undefined,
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

  // 1. Flagship Ecosystem Brand (ALKOTA)
  const baseBrand = getPublishedBrand(slug)
  if (baseBrand) {
    const cms = await getPublishedMerchandisingPage(`brands-${baseBrand.slug}`)
    const brand = cms
      ? {
          ...baseBrand,
          heroImage: cms.heroImageUrl || baseBrand.heroImage,
          headline: cms.blocks?.[0]?.heading || baseBrand.headline,
          intro: cms.blocks?.[0]?.body || baseBrand.intro,
        }
      : baseBrand

    const slugs = (await getPublishedStorefrontBrands()).brands
      .filter((b) => brand.relatedCatalogueBrands.some((name) => b.name.toLowerCase().includes(name.toLowerCase())))
      .map((b) => b.slug)
    const related = slugs.length > 0 ? (await searchCatalogue({ filters: { brand: slugs }, limit: 4 })).products : []

    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'Brand',
        name: brand.name,
        description: brand.intro,
        logo: `${SITE_URL}${brand.logoDark}`,
        url: `${SITE_URL}/brands/${brand.slug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Brands', item: `${SITE_URL}/brands` },
          { '@type': 'ListItem', position: 3, name: brand.name, item: `${SITE_URL}/brands/${brand.slug}` },
        ],
      },
    ]

    return (
      <>
        <JsonLd data={jsonLd} />
        <BrandHubView brand={brand} products={related} />
      </>
    )
  }

  // 2. Supabase Manufacturer / House Brand
  const catBrand = await getPublishedCatalogueBrandPageData(slug)
  if (!catBrand) notFound()

  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Brand',
      name: catBrand.name,
      description: catBrand.editorial.summary,
      url: catBrand.seo.canonicalUrl,
      ...(catBrand.logoUrl ? { logo: catBrand.logoUrl } : {}),
      ...(catBrand.websiteUrl ? { sameAs: catBrand.websiteUrl } : {}),
    },
  ]

  if (catBrand.products.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${catBrand.name} Products at Peak Bikes`,
      itemListElement: catBrand.products.slice(0, 12).map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${SITE_URL}/products/${p.slug}`,
        name: p.name,
      })),
    })
  }

  if (catBrand.faqs.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: catBrand.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    })
  }

  return (
    <>
      <JsonLd data={jsonLd} />
      <ManufacturerBrandView brand={catBrand} />
    </>
  )
}
