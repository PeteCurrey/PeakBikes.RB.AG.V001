'use client'

import React from 'react'
import { ArrowRight, ChevronRight, ShoppingBag, Repeat } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'
import type { StorefrontProduct } from '@/lib/storefront/catalogue'
import { setBrandAttribution, trackBrandEvent } from '@/lib/analytics/brand-events'
import { useCookieConsent } from '@/context/CookieConsentContext'
import { Photo } from '@/components/ui/Photo'

export function Project01ComponentsView({ brand, products }: { brand: BrandEcosystemEntry; products: StorefrontProduct[] }) {
  const { consent } = useCookieConsent()
  const consentGranted = consent.analytics ?? true
  const project = brand.flagshipProject

  return (
    <div className="pt-[var(--nav-height)] min-h-screen bg-page text-ink pb-20">
      <section className="bg-white border-b border-line">
        <div className="max-w-7xl mx-auto px-6 py-10 space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
            <Link to="/" className="hover:text-alkota">Home</Link>
            <ChevronRight size={12} />
            <Link to="/brands" className="hover:text-alkota">Brands</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}`} className="hover:text-alkota">{brand.name}</Link>
            <ChevronRight size={12} />
            <Link to={`/brands/${brand.slug}/${project.slug}`} className="hover:text-alkota">{project.name}</Link>
            <ChevronRight size={12} />
            <span className="text-ink font-medium">Components</span>
          </nav>

          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-alkota-dark">
            {project.codeName} · Planned Components
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink">
            Project 01 Components
          </h1>
          <p className="text-base text-body max-w-2xl leading-relaxed">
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
              className="rounded-[4px] bg-white border border-line overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] bg-night overflow-hidden">
                  {comp.image ? (
                    <Photo
                      src={comp.image}
                      alt={`${comp.manufacturer} ${comp.product}`}
                      className="w-full h-full object-cover"
                      sizes="(max-width: 767px) 100vw, 33vw"
                    />
                  ) : null}
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded-[3px] bg-night/85 text-white text-xs font-semibold uppercase tracking-wider">
                    {comp.status}
                  </span>
                  <span
                    className={`absolute top-3 right-3 px-2 py-0.5 rounded-[3px] text-xs font-semibold uppercase tracking-wider ${
                      isExact
                        ? 'bg-emerald-600 text-white'
                        : isAlternative
                          ? 'bg-amber-600 text-white'
                          : 'bg-white/90 text-body'
                    }`}
                  >
                    {isExact ? 'Exact Match' : isAlternative ? 'Related Alternative' : 'Not Stocked'}
                  </span>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-alkota-dark">
                      {comp.category} · {comp.manufacturer}
                    </p>
                    {comp.category === 'Chassis' && <p className="text-xs text-muted">Concept visualisation</p>}
                    <h2 className="text-lg font-semibold text-ink mt-0.5">{comp.product}</h2>
                    <p className="text-xs text-muted">{comp.variant}</p>
                  </div>
                  <p className="text-xs text-body leading-relaxed">{comp.description}</p>
                  <div className="pt-2 border-t border-line space-y-1">
                    {comp.technicalData.map((td) => (
                      <div key={td.label} className="flex justify-between text-xs">
                        <span className="text-muted">{td.label}</span>
                        <span className="font-medium text-ink">{td.value}</span>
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
                    className="w-full inline-flex items-center justify-between rounded-[4px] bg-night px-4 py-2.5 text-xs font-semibold text-white hover:bg-alkota transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShoppingBag size={13} />
                      Exact Match · {liveProduct.inStock ? 'In Stock' : 'Out of Stock'} · £{liveProduct.price.toLocaleString()}
                    </span>
                    <ArrowRight size={13} />
                  </Link>
                ) : isAlternative && liveProduct ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted leading-snug">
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
                      className="w-full inline-flex items-center justify-between rounded-[4px] border border-ink bg-page px-4 py-2.5 text-xs font-semibold text-ink hover:border-alkota hover:text-alkota transition-colors"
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
                  <div className="w-full px-4 py-2.5 rounded-[4px] bg-page border border-line text-xs font-medium text-muted">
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
