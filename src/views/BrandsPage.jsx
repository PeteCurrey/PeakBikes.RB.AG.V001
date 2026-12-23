"use client"

import React from 'react'
import { Link } from '@/lib/next-link'
import { PageHero } from '../components/layout/PageHero'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'
import { getAllPublishedEcosystemBrands } from '../lib/brands/ecosystem'

export default function BrandsPage() {
  const { brands, products } = useStorefrontCatalogue()
  const ecosystemBrands = getAllPublishedEcosystemBrands()

  return (
    <div className="min-h-screen bg-page">
      <PageHero title="Brands" intro="The brands in our catalogue." crumbs={[{ label: 'Home', href: '/' }, { label: 'Brands' }]} />

      <div className="wrap space-y-5 py-10 lg:py-16">
        {ecosystemBrands.map((brand) => (
          <Link key={brand.slug} to={`/brands/${brand.slug}`} className="group grid overflow-hidden rounded border border-line bg-surface hover:border-alkota lg:grid-cols-2">
            <img src={brand.heroImage} alt={brand.heroAlt} className="aspect-[16/9] h-full w-full object-cover" />
            <div className="flex flex-col items-start justify-center gap-3 p-6 lg:p-10">
              <img src={brand.logoDark} alt={brand.name} className="h-7 w-auto object-contain" />
              <h2 className="text-2xl font-medium group-hover:text-alkota-dark">
                {brand.name} {brand.flagshipProject.name}
              </h2>
              <p className="text-sm font-medium text-alkota-dark">{brand.flagshipProject.programmeStatus}</p>
              <p className="text-base text-body">{brand.intro}</p>
            </div>
          </Link>
        ))}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {brands.map((brand) => {
            const count = products.filter((p) => p.brand.toLowerCase() === brand.name.toLowerCase()).length
            return (
              <Link key={brand.id} to={brand.url} className="group flex flex-col rounded border border-line bg-surface p-6 hover:border-ink">
                <span className="flex h-10 items-center">
                  {brand.logo && <img src={brand.logo} alt="" className="max-h-8 w-auto max-w-[140px] object-contain" />}
                </span>
                <h2 className="mt-3 text-xl font-medium group-hover:text-brand">{brand.name}</h2>
                <p className="mt-1.5 text-base text-body">{brand.tagline || brand.description}</p>
                {count > 0 && <p className="mt-3 text-sm text-muted">{count === 1 ? '1 product' : `${count} products`}</p>}
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
