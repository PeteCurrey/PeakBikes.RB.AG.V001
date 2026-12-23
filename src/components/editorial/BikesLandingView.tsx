'use client'

import React from 'react'
import { Link } from '@/lib/next-link'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'
import { BIKE_CATEGORIES, BIKE_CATEGORY_ORDER, MAIN_BIKES_EDITORIAL_ARTICLES, RIDE_YOUR_WAY_STYLES } from '@/data/bikes-editorial'
import { MEDIA_REGISTRY } from '@/data/media'
import type { StorefrontProduct } from '@/lib/storefront/catalogue'
import type { PublishedStorefrontPageOverride } from '@/lib/storefront/merchandising'
import { PageHero } from '@/components/layout/PageHero'
import BrandBar from '@/components/sections/BrandBar.jsx'
import { EmptyCatalogueState } from '@/components/ui/EmptyCatalogueState'
import { LinkCard } from '@/components/ui/LinkCard'
import ProductCard from '@/components/ui/ProductCard.jsx'
import { heroFromCms, pickFeatured } from './cms'

const BIKE_CATEGORY_NAMES = ['Full Suspension', 'Hardtail', 'Electric MTB']
const BIKE_SUBCATEGORIES = ['full-suspension', 'hardtail', 'electric', 'downhill', 'dirt-jump', 'kids']

export function BikesLandingView({ cmsOverride = null }: { cmsOverride?: PublishedStorefrontPageOverride | null }) {
  const { products } = useStorefrontCatalogue() as { products: StorefrontProduct[] }
  const bikes = products.filter(
    (p) => BIKE_CATEGORY_NAMES.includes(p.category) || BIKE_SUBCATEGORIES.includes(p.subcategory || '')
  )
  const featured = pickFeatured(bikes, cmsOverride)
  const hero = heroFromCms(cmsOverride, {
    title: 'Find your next bike.',
    intro: 'Mountain, road, gravel, electric and kids. Choose a type, or filter every bike we list.',
    image: { src: MEDIA_REGISTRY.heroMain.src, alt: MEDIA_REGISTRY.heroMain.alt },
  })

  return (
    <div className="bg-page">
      <PageHero title={hero.title} intro={hero.intro} image={hero.image} crumbs={[{ label: 'Home', href: '/' }, { label: 'Bikes' }]}>
        <Link href="/bikes/all" className="btn btn-primary min-h-[52px] px-7 text-base">See all bikes</Link>
        <Link href="/info/advice" className="btn btn-on-dark min-h-[52px] px-7 text-base">Find your size</Link>
      </PageHero>

      <section aria-label="Types of bike" className="wrap py-12 lg:py-20">
        <h2 className="title-section mb-7">Shop by type</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {BIKE_CATEGORY_ORDER.map((slug) => (
            <LinkCard key={slug} title={BIKE_CATEGORIES[slug].name} text={BIKE_CATEGORIES[slug].cardDescription} href={`/bikes/${slug}`} cta={`See ${BIKE_CATEGORIES[slug].name.toLowerCase()}`} />
          ))}
        </div>
      </section>

      {featured.length > 0 ? (
        <section aria-label="Featured bikes" className="border-t border-line bg-surface">
          <div className="wrap py-12 lg:py-20">
            <h2 className="title-section mb-7">Bikes you can order now</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
              {featured.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </div>
        </section>
      ) : (
        <EmptyCatalogueState
          {...(products.length > 0 && { heading: 'We have no bikes to order online at the moment', message: 'Tell us what you are looking for, or book the bike you have into the workshop.' })}
        />
      )}

      <section aria-label="Riding styles" className="border-t border-line">
        <div className="wrap py-12 lg:py-20">
          <h2 className="title-section mb-7">Mountain bikes by how you ride</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {RIDE_YOUR_WAY_STYLES.map((style) => (
              <LinkCard key={style.id} title={style.title} text={style.description} href={style.href} cta="See bikes" />
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Guides" className="border-t border-line bg-surface">
        <div className="wrap py-12 lg:py-20">
          <h2 className="title-section mb-7">Help with choosing and owning</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {MAIN_BIKES_EDITORIAL_ARTICLES.map((article) => (
              <LinkCard key={article.title} title={article.title} text={article.description} href={article.href} cta={article.cta} />
            ))}
          </div>
        </div>
      </section>

      <BrandBar />
    </div>
  )
}
