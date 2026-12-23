'use client'

import React from 'react'
import { Link } from '@/lib/next-link'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'
import { BIKE_CATEGORIES, BIKE_CATEGORY_ORDER, type BikeCategorySlug } from '@/data/bikes-editorial'
import type { StorefrontProduct } from '@/lib/storefront/catalogue'
import type { PublishedStorefrontPageOverride } from '@/lib/storefront/merchandising'
import { PageHero } from '@/components/layout/PageHero'
import { LinkCard } from '@/components/ui/LinkCard'
import ProductCard from '@/components/ui/ProductCard.jsx'
import { heroFromCms, pickFeatured } from './cms'

const MOUNTAIN = ['full-suspension', 'hardtail', 'downhill', 'dirt-jump']

function inCategory(product: StorefrontProduct, slug: BikeCategorySlug) {
  if (product.subcategory === slug) return true
  if (slug === 'electric') return product.category === 'Electric MTB'
  if (slug === 'mountain') {
    return MOUNTAIN.includes(product.subcategory || '') || ((product.category === 'Full Suspension' || product.category === 'Hardtail') && product.subcategory !== 'kids')
  }
  return false
}

export function CategoryLandingView({ slug, cmsOverride = null }: { slug: BikeCategorySlug; cmsOverride?: PublishedStorefrontPageOverride | null }) {
  const config = BIKE_CATEGORIES[slug]
  const { products } = useStorefrontCatalogue() as { products: StorefrontProduct[] }
  const bikes = pickFeatured(products.filter((p) => inCategory(p, slug)), cmsOverride)
  const hero = heroFromCms(cmsOverride, {
    title: config.name,
    intro: config.heroCopy,
    image: config.heroImage ?? null,
  })
  const notice = config.emptyCatalogueNotice

  return (
    <div className="bg-page">
      <PageHero
        title={hero.title}
        intro={hero.intro}
        image={hero.image}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Bikes', href: '/bikes' }, { label: config.name }]}
      />

      <section aria-label={config.name} className="wrap py-10 lg:py-16">
        {bikes.length > 0 ? (
          <>
            <h2 className="title-section mb-7">{bikes.length === 1 ? '1 bike' : `${bikes.length} bikes`} to order online</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
              {bikes.slice(0, 8).map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
            <Link href={config.catalogueHref} className="btn btn-secondary mt-7">{config.catalogueCta}</Link>
          </>
        ) : (
          <div className="rounded border border-line bg-surface p-6 sm:p-10">
            <h2 className="text-2xl font-medium">{notice?.heading ?? `We have no ${config.name.toLowerCase()} to order online at the moment.`}</h2>
            <p className="mt-2 max-w-2xl text-base text-body">{notice?.body ?? 'Browse the bikes we do have, or tell us what you are looking for.'}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={notice?.primaryCta.href ?? '/bikes/all'} className="btn btn-primary">{notice?.primaryCta.label ?? 'See all bikes'}</Link>
              <Link href={notice?.secondaryCta.href ?? '/info/contact'} className="btn btn-secondary">{notice?.secondaryCta.label ?? 'Contact us'}</Link>
            </div>
          </div>
        )}
      </section>

      <section aria-label="Types" className="border-t border-line bg-surface">
        <div className="wrap py-12 lg:py-20">
          <h2 className="title-section mb-7">Types of {config.name.toLowerCase()}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {config.subcategories.map((sub) => (
              <LinkCard key={sub.slug} title={sub.title} text={sub.description} note={sub.specs} href={sub.href} cta={sub.href.startsWith('/info/') ? 'Read the guide' : 'See more'} />
            ))}
          </div>
        </div>
      </section>

      <section id="buying-guide" aria-label="Buying guide" className="border-t border-line">
        <div className="wrap py-12 lg:py-20">
          <h2 className="title-section max-w-3xl">{config.buyingGuide.heading}</h2>
          <p className="mt-3 max-w-2xl text-base text-body">{config.buyingGuide.intro}</p>
          <dl className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {config.buyingGuide.pillars.map((pillar) => (
              <div key={pillar.number} className="border-t border-line-strong pt-4">
                <dt className="text-lg font-medium">{pillar.title}</dt>
                <dd className="mt-2 text-base text-body">
                  {pillar.detail}
                  {pillar.linkHref && pillar.linkLabel && (
                    <Link href={pillar.linkHref} className="mt-2 block font-semibold text-brand underline-offset-4 hover:underline">{pillar.linkLabel}</Link>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-label="More help" className="border-t border-line bg-surface">
        <div className="wrap py-12 lg:py-16">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {config.editorialLinks.map((item) => (
              <LinkCard key={item.title} title={item.title} text={item.description} href={item.href} cta={item.cta} />
            ))}
          </div>
          <nav aria-label="Other types of bike" className="mt-8 flex flex-wrap items-center gap-2">
            <span className="mr-2 text-sm font-semibold">Other bikes</span>
            {BIKE_CATEGORY_ORDER.filter((s) => s !== slug).map((s) => (
              <Link key={s} href={`/bikes/${s}`} className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong px-4 text-sm font-medium hover:border-ink">
                {BIKE_CATEGORIES[s].name}
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </div>
  )
}
