'use client'

import React from 'react'
import { ArrowRight, ChevronRight, ShoppingBag, Repeat } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'
import { setBrandAttribution, trackBrandEvent } from '@/lib/analytics/brand-events'
import { useCookieConsent } from '@/context/CookieConsentContext'

export function Project01ComponentsView({ brand }: { brand: BrandEcosystemEntry }) {
  const { products } = useStorefrontCatalogue()
  const { consent } = useCookieConsent()
  const consentGranted = consent.analytics ?? true
  const project = brand.flagshipProject

  return (
    <div className="pt-[var(--pb-nav-height,112px)] min-h-screen bg-[#F7F7F5] text-[#17191B] pb-20">
      <section className="bg-white border-b border-[#E5E5E2]">
        <div className="max-w-7xl mx-auto px-6 py-10 space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#74787B]">
            <Link to="/" className="hover:text-[#E65B27]">Home</Link>
            <ChevronRight size={12} />
            <Link to="/brands" className="hover:text-[#E65B27]">Brands</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}`} className="hover:text-[#E65B27]">{brand.name}</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}/${project.slug}`} className="hover:text-[#E65B27]">{project.name}</Link>
            <ChevronRight size={12} />
            <span className="text-[#17191B] font-medium">Components</span>
          </nav>

          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27]">
            {project.codeName} · Planned Components
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#17191B]">
            Project 01 Components
          </h1>
          <p className="text-base text-[#373B3E] max-w-2xl leading-relaxed">
            The main components ALKOTA plans to use. They are still under review and may change. If we sell a part, you will see a link to it.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {project.components.map((comp) => {
          const liveProduct = comp.peakBikesProductSlug
            ? products.find((p: { slug: string; name: string; price: number; inStock?: boolean }) => p.slug === comp.peakBikesProductSlug)
            : null
          const isExact = comp.catalogueMatchType === 'exact' && Boolean(liveProduct)
          const isAlternative = comp.catalogueMatchType === 'alternative' && Boolean(liveProduct)

          return (
            <article
              key={comp.id}
              onClick={() =>
                trackBrandEvent(
                  'project01_component_click',
                  { brand: brand.slug, component: comp.id },
                  { consentGranted }
                )
              }
              className="rounded-[4px] bg-white border border-[#E5E5E2] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] bg-[#17191B] overflow-hidden">
                  {comp.image ? (
                    <img
                      src={comp.image}
                      alt={`${comp.manufacturer} ${comp.product}`}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded-[3px] bg-[#17191B]/85 text-white text-[10px] font-semibold uppercase tracking-wider">
                    {comp.status}
                  </span>
                  <span
                    className={`absolute top-3 right-3 px-2 py-0.5 rounded-[3px] text-[10px] font-semibold uppercase tracking-wider ${
                      isExact
                        ? 'bg-emerald-600 text-white'
                        : isAlternative
                          ? 'bg-amber-600 text-white'
                          : 'bg-white/90 text-[#373B3E]'
                    }`}
                  >
                    {isExact ? 'Exact Match' : isAlternative ? 'Related Alternative' : 'Not Stocked'}
                  </span>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E65B27]">
                      {comp.category} · {comp.manufacturer}
                    </p>
                    {comp.category === 'Chassis' && <p className="text-xs text-[#74787B]">Concept visualisation</p>}
                    <h2 className="text-lg font-semibold text-[#17191B] mt-0.5">{comp.product}</h2>
                    <p className="text-xs text-[#74787B]">{comp.variant}</p>
                  </div>
                  <p className="text-xs text-[#373B3E] leading-relaxed">{comp.description}</p>
                  <div className="pt-2 border-t border-[#E5E5E2] space-y-1">
                    {comp.technicalData.map((td) => (
                      <div key={td.label} className="flex justify-between text-xs">
                        <span className="text-[#74787B]">{td.label}</span>
                        <span className="font-medium text-[#17191B]">{td.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0 space-y-2">
                {isExact && liveProduct ? (
                  <Link
                    to={`/products/${liveProduct.slug}`}
                    onClick={() => {
                      setBrandAttribution(brand.slug, '/brands/alkota/project-01/components')
                      trackBrandEvent(
                        'brand_product_click',
                        { brand: brand.slug, productSlug: liveProduct.slug, matchType: 'exact' },
                        { consentGranted }
                      )
                    }}
                    className="w-full inline-flex items-center justify-between rounded-[4px] bg-[#17191B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E65B27] transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShoppingBag size={13} />
                      Exact Match · {liveProduct.inStock ? 'In Stock' : 'Out of Stock'} · £{liveProduct.price.toLocaleString()}
                    </span>
                    <ArrowRight size={13} />
                  </Link>
                ) : isAlternative && liveProduct ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-[#74787B] leading-snug">
                      {comp.catalogueMatchNote}
                    </p>
                    <Link
                      to={`/products/${liveProduct.slug}`}
                      onClick={() => {
                        setBrandAttribution(brand.slug, '/brands/alkota/project-01/components')
                        trackBrandEvent(
                          'brand_product_click',
                          { brand: brand.slug, productSlug: liveProduct.slug, matchType: 'alternative' },
                          { consentGranted }
                        )
                      }}
                      className="w-full inline-flex items-center justify-between rounded-[4px] border border-[#17191B] bg-[#F7F7F5] px-4 py-2.5 text-xs font-semibold text-[#17191B] hover:border-[#E65B27] hover:text-[#E65B27] transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate pr-2">
                        <Repeat size={13} className="shrink-0" />
                        <span className="truncate">
                          Alternative: {liveProduct.name} · £{liveProduct.price.toLocaleString()}
                        </span>
                      </span>
                      <ArrowRight size={13} className="shrink-0" />
                    </Link>
                  </div>
                ) : (
                  <div className="w-full px-4 py-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-[11px] font-medium text-[#74787B]">
                    {(comp.catalogueMatchType === 'not_stocked' && comp.catalogueMatchNote) || 'Not currently stocked by Peak Bikes.'}
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
