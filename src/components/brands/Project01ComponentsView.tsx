'use client'

import React from 'react'
import { ArrowRight, ChevronRight, ShoppingBag } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'
import { trackBrandEvent } from '@/lib/analytics/brand-events'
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
            {project.codeName} · Integrated Build Architecture
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#17191B]">
            Project 01 Component Architecture
          </h1>
          <p className="text-base text-[#373B3E] max-w-2xl leading-relaxed">
            Verified R00 development component selections. Where an equivalent or matching component is stocked by Peak Bikes, live catalogue pricing and availability are linked directly.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {project.components.map((comp) => {
          const liveProduct = comp.peakBikesProductSlug
            ? products.find((p: { slug: string }) => p.slug === comp.peakBikesProductSlug)
            : null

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
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E65B27]">
                      {comp.category} · {comp.manufacturer}
                    </p>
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

              <div className="p-5 pt-0">
                {liveProduct ? (
                  <Link
                    to={`/products/${liveProduct.slug}`}
                    onClick={() =>
                      trackBrandEvent(
                        'brand_product_click',
                        { brand: brand.slug, productSlug: liveProduct.slug },
                        { consentGranted }
                      )
                    }
                    className="w-full inline-flex items-center justify-between rounded-[4px] bg-[#17191B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E65B27] transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShoppingBag size={13} />
                      In Peak Bikes Stock · £{liveProduct.price.toLocaleString()}
                    </span>
                    <ArrowRight size={13} />
                  </Link>
                ) : (
                  <div className="w-full px-4 py-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-[11px] font-medium text-[#74787B]">
                    Project 01 R00 Development Specification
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
