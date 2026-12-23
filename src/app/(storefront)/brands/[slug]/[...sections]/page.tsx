import React from 'react'
import type { Metadata } from 'next'
import { SITE_URL } from '@/config/site'
import { notFound } from 'next/navigation'
import { getPublishedBrand } from '@/lib/brands/ecosystem'
import { getPublishedMerchandisingPage } from '@/lib/storefront/merchandising'
import { Project01FlagshipView } from '@/components/brands/Project01FlagshipView'
import { Project01EngineeringView } from '@/components/brands/Project01EngineeringView'
import { getProductsBySlugs } from '@/lib/storefront/catalogue'
import { Project01ComponentsView } from '@/components/brands/Project01ComponentsView'
import { JsonLd } from '@/components/seo/JsonLd'
import { BrandJournalView } from '@/components/brands/BrandJournalView'



/** Built when first asked for, then stored. */
export const generateStaticParams = () => []

function resolveBrandSection(slug: string, sections: string[]) {
  const brand = getPublishedBrand(slug)
  if (!brand) return null

  const path = sections.join('/').toLowerCase()
  if (path === 'project-01') return { brand, view: 'flagship' as const }
  if (path === 'project-01/engineering') return { brand, view: 'engineering' as const }
  if (path === 'project-01/components') return { brand, view: 'components' as const }
  if (path === 'journal') return { brand, view: 'journal' as const }
  return null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; sections: string[] }>
}): Promise<Metadata> {
  const { slug, sections } = await params
  const resolved = resolveBrandSection(slug, sections)
  if (!resolved) {
    return {
      title: 'Page Not Found | Peak Bikes',
      robots: { index: false, follow: false },
    }
  }

  const { brand, view } = resolved
  const project = brand.flagshipProject
  const cmsSlug = `brands-${brand.slug}-${sections.join('-').toLowerCase()}`
  const cms = await getPublishedMerchandisingPage(cmsSlug)
  const canonical = `${SITE_URL}/brands/${brand.slug}/${sections.join('/')}`

  const metaByView = {
    flagship: {
      title: cms?.seoTitle || `${brand.name} ${project.name} | Pre-Production Development | Peak Bikes`,
      description: cms?.seoDescription || project.summary,
      image: cms?.ogImageUrl || project.finishes[0].heroImage,
    },
    engineering: {
      title: cms?.seoTitle || `${brand.name} ${project.name} Engineering (${project.revision}) | Peak Bikes`,
      description: cms?.seoDescription || `Travel targets, materials, suspension layout and frame standards for ${brand.name} ${project.name}.`,
      image: cms?.ogImageUrl || '/images/brands/alkota/project-01/technical-cad-engineering-material.jpg',
    },
    components: {
      title: cms?.seoTitle || `${brand.name} ${project.name} Component Architecture | Peak Bikes`,
      description: cms?.seoDescription || `Explore the ${brand.name} ${project.name} planned components, still under review.`,
      image: cms?.ogImageUrl || '/images/brands/alkota/project-01/component-fox-38-factory.jpg',
    },
    journal: {
      title: cms?.seoTitle || `${brand.name} Development Journal | Peak Bikes`,
      description: cms?.seoDescription || `Published engineering notes and development milestones for ${brand.name} ${project.name}.`,
      image: cms?.ogImageUrl || '/images/brands/alkota/project-01/pete-currey-workshop-laboratory.jpg',
    },
  }[view]

  return {
    title: metaByView.title,
    description: metaByView.description,
    alternates: { canonical },
    openGraph: {
      title: metaByView.title,
      description: metaByView.description,
      url: canonical,
      images: [{ url: `${SITE_URL}${metaByView.image}` }],
      type: view === 'journal' ? 'article' : 'website',
    },
  }
}

export default async function BrandNestedSectionPage({
  params,
}: {
  params: Promise<{ slug: string; sections: string[] }>
}) {
  const { slug, sections } = await params
  const resolved = resolveBrandSection(slug, sections)
  if (!resolved) notFound()

  const { brand, view } = resolved
  const project = brand.flagshipProject
  const canonical = `${SITE_URL}/brands/${brand.slug}/${sections.join('/')}`

  // Structured data: WebPage / Article + BreadcrumbList (never misleading Product/Offer for pre-production bike)
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': view === 'journal' ? 'Article' : 'WebPage',
      name: `${brand.name} ${project.name} — ${view}`,
      url: canonical,
      about: {
        '@type': 'Brand',
        name: brand.name,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Brands', item: `${SITE_URL}/brands` },
        { '@type': 'ListItem', position: 3, name: brand.name, item: `${SITE_URL}/brands/${brand.slug}` },
        { '@type': 'ListItem', position: 4, name: sections.join(' / '), item: canonical },
      ],
    },
  ]

  const parts =
    view === 'components' && 'components' in project
      ? await getProductsBySlugs((project.components as { peakBikesProductSlug?: string }[]).flatMap((part) => part.peakBikesProductSlug ?? []))
      : []

  return (
    <>
      <JsonLd data={jsonLd} />
      {view === 'flagship' && <Project01FlagshipView brand={brand} />}
      {view === 'engineering' && <Project01EngineeringView brand={brand} />}
      {view === 'components' && <Project01ComponentsView brand={brand} products={parts} />}
      {view === 'journal' && <BrandJournalView brand={brand} />}
    </>
  )
}
