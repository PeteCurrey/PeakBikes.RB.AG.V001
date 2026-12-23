"use client"

import React from 'react'
import { Link } from '@/lib/next-link'
import { useStorefrontCatalogue } from '../../context/StorefrontCatalogueContext.jsx'

export default function BrandBar() {
  const { brands } = useStorefrontCatalogue()
  if (brands.length === 0) return null

  return (
    <section aria-label="Brands" className="border-t border-line bg-surface">
      <div className="wrap flex flex-wrap items-center gap-x-10 gap-y-3 py-8">
        <h2 className="text-base font-semibold text-ink">Brands we list</h2>
        <ul className="flex flex-wrap items-center gap-x-10 gap-y-2">
          {brands.map((brand) => (
            <li key={brand.id}>
              <Link to={brand.url} className="flex min-h-[44px] items-center text-lg font-medium text-body hover:text-brand">
                {brand.logo ? (
                  <img src={brand.logo} alt={brand.name} loading="lazy" className="h-7 w-auto max-w-[130px] object-contain" />
                ) : (
                  brand.name
                )}
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/brands" className="flex min-h-[44px] items-center text-sm font-semibold text-brand underline-offset-4 hover:underline lg:ml-auto">
          All brands
        </Link>
      </div>
    </section>
  )
}
