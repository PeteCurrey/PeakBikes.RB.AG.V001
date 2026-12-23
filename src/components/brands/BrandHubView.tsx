'use client'

import React, { useEffect } from 'react'
import { ArrowRight, BookOpen, ChevronRight, Compass, ExternalLink, Layers, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'
import type { BrandEcosystemEntry } from '@/lib/brands/ecosystem'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'
import ProductCard from '@/components/ui/ProductCard.jsx'
import { setBrandAttribution, trackBrandEvent } from '@/lib/analytics/brand-events'
import { useCookieConsent } from '@/context/CookieConsentContext'

export function BrandHubView({ brand }: { brand: BrandEcosystemEntry }) {
  const { products } = useStorefrontCatalogue()
  const { consent } = useCookieConsent()
  const consentGranted = consent.analytics ?? true

  useEffect(() => {
    trackBrandEvent(
      'brand_landing_view',
      { brand: brand.slug },
      { onceKey: `hub-${brand.slug}`, consentGranted }
    )
  }, [brand.slug, consentGranted])

  const relatedProducts = products
    .filter((p: { brand: string }) =>
      brand.relatedCatalogueBrands.some((b) => p.brand.toLowerCase().includes(b.toLowerCase()))
    )
    .slice(0, 4)

  const project = brand.flagshipProject
  const publishedJournal = brand.journal.filter((j) => j.status === 'published').slice(0, 3)

  return (
    <div className="bg-[#F7F7F5] text-[#17191B] pb-20">
      {/* A. Brand Hero */}
      <section className="relative min-h-[82vh] w-full flex items-center overflow-hidden bg-[#17191B]">
        <img
          src={brand.heroImage}
          alt={brand.heroAlt}
          className="absolute inset-0 w-full h-full object-cover object-center"
          fetchPriority="high"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17191B]/90 via-[#17191B]/55 to-[#17191B]/20"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-20 w-full">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/70 mb-6">
            <Link to="/" className="hover:text-white">Home</Link>
            <ChevronRight size={12} />
            <Link to="/brands" className="hover:text-white">Brands</Link>
            <ChevronRight size={12} />
            <span className="text-white font-medium">{brand.name}</span>
          </nav>

          <div className="mb-5">
            <img
              src={brand.logoLight}
              alt={brand.name}
              className="h-9 sm:h-11 w-auto object-contain brightness-0 invert"
            />
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27] mb-3">
            {brand.tagline}
          </p>
          <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-white max-w-2xl leading-[1.04]">
            {brand.headline}
          </h1>
          <p className="text-base sm:text-lg text-[#E5E5E2] max-w-xl mt-5 leading-relaxed">
            {brand.intro}
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <Link
              to={`/brands/${brand.slug}/${project.slug}`}
              onClick={() =>
                trackBrandEvent('brand_cta_click', { brand: brand.slug, target: 'project-01' }, { consentGranted })
              }
              className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#C94A1B] transition-colors"
            >
              Explore Project 01 <ArrowRight size={14} />
            </Link>
            <Link
              to={`/brands/${brand.slug}/${project.slug}/engineering`}
              onClick={() =>
                trackBrandEvent('brand_cta_click', { brand: brand.slug, target: 'engineering' }, { consentGranted })
              }
              className="inline-flex items-center gap-2 rounded-[4px] border border-white/35 bg-white/10 backdrop-blur-sm px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/20 transition-colors"
            >
              Explore Engineering
            </Link>
            {brand.websiteUrl && (
              <a
                href={brand.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-[4px] border border-white/35 bg-white/10 backdrop-blur-sm px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/20 transition-colors"
              >
                Official {brand.name} Website <ExternalLink size={13} />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* B. Brand Philosophy */}
      <section className="bg-white border-b border-[#E5E5E2] py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27]">
              Engineering Philosophy
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#17191B]">
              One Bike. No Filler Models.
            </h2>
            {brand.story.map((p, idx) => (
              <p key={idx} className="text-sm sm:text-base text-[#373B3E] leading-relaxed">
                {p}
              </p>
            ))}
          </div>
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-[#E5E5E2]">
              <img
                src="/images/brands/alkota/project-01/laboratory-stress-fatigue-bench.jpg"
                alt="Concept image: a design meeting with Project 01 in the background"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded-[3px] bg-[#17191B]/85 px-2 py-1 text-xs text-white">Concept visualisation</span>
            </div>
          </div>
        </div>
      </section>

      {/* C. Featured Project: Project 01 */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="rounded-[4px] bg-white border border-[#E5E5E2] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto bg-[#17191B]">
              <img
                src={project.finishes[1].studioImage}
                alt={project.finishes[1].alt}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded-[3px] bg-[#17191B]/85 px-2 py-1 text-xs text-white">Concept visualisation</span>
            </div>
            <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <span className="inline-block px-2.5 py-1 rounded-[3px] bg-[#F7F7F5] border border-[#E5E5E2] text-[11px] font-semibold uppercase tracking-wider text-[#E65B27]">
                  {project.programmeStatus} · {project.revision}
                </span>
                <h2 className="text-3xl font-semibold text-[#17191B]">{project.name}</h2>
                <p className="text-sm text-[#373B3E] leading-relaxed">{project.summary}</p>
                <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2]">
                    <div className="text-[#74787B] uppercase font-semibold">Travel Target</div>
                    <div className="text-[#17191B] font-semibold mt-0.5">160 mm / 150 mm</div>
                  </div>
                  <div className="p-3 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2]">
                    <div className="text-[#74787B] uppercase font-semibold">Wheel Platform</div>
                    <div className="text-[#17191B] font-semibold mt-0.5">29&quot; / 29&quot; Primary</div>
                  </div>
                </div>
              </div>
              <Link
                to={`/brands/${brand.slug}/${project.slug}`}
                className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#17191B] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#E65B27] transition-colors"
              >
                Open Project 01 Experience <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* D. Engineering Preview */}
      <section className="bg-white border-y border-[#E5E5E2] py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27] mb-1">
                R00 Development Baseline
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#17191B]">
                Engineering Architecture
              </h2>
            </div>
            <div className="flex gap-3">
              <Link
                to={`/brands/${brand.slug}/${project.slug}/engineering`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E65B27] hover:underline"
              >
                <Compass size={14} /> Full Engineering Overview
              </Link>
              <Link
                to={`/brands/${brand.slug}/${project.slug}/components`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] hover:text-[#E65B27]"
              >
                <Wrench size={14} /> Component Architecture
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {project.specs.slice(0, 4).map((spec) => (
              <div key={spec.id} className="p-5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#74787B]">
                  <span>{spec.category}</span>
                  <span className="text-[#E65B27]">{spec.statusLabel}</span>
                </div>
                <div className="text-xl font-semibold text-[#17191B]">
                  {spec.value} {spec.unit || ''}
                </div>
                <div className="text-xs font-medium text-[#373B3E]">{spec.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* E. Development Journal */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27] mb-1">
                Development Log
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#17191B]">
                ALKOTA Development Journal
              </h2>
            </div>
            <Link
              to={`/brands/${brand.slug}/journal`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E65B27] hover:underline"
            >
              <BookOpen size={14} /> View All Entries
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {publishedJournal.map((entry) => (
              <Link
                key={entry.id}
                to={`/brands/${brand.slug}/journal#${entry.slug}`}
                className="group rounded-[4px] bg-white border border-[#E5E5E2] overflow-hidden flex flex-col hover:border-[#E65B27] transition-colors"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#17191B]">
                  <img
                    src={entry.heroImage}
                    alt={entry.heroAlt}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E65B27] mb-1">
                      {entry.sequence} · {entry.category} · {entry.date}
                    </div>
                    <h3 className="text-base font-semibold text-[#17191B] group-hover:text-[#E65B27] transition-colors">
                      {entry.title}
                    </h3>
                    <p className="text-xs text-[#373B3E] mt-1.5 line-clamp-2">{entry.summary}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#17191B] inline-flex items-center gap-1">
                    Read Entry <ArrowRight size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* F. Related Peak Bikes Catalogue Products */}
      {relatedProducts.length > 0 && (
        <section className="bg-white border-t border-[#E5E5E2] py-16">
          <div className="max-w-7xl mx-auto px-6 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27] mb-1">
                  Peak Bikes Stock
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold text-[#17191B]">
                  Related Components &amp; Gear in Stock
                </h2>
              </div>
              <Link
                to="/components"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] hover:text-[#E65B27]"
              >
                <Layers size={14} /> Browse All Components
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedProducts.map((p: { id: string; slug?: string }) => (
                <div
                  key={p.id}
                  onClick={() => {
                    setBrandAttribution(brand.slug, `/brands/${brand.slug}`)
                    if (p.slug) {
                      trackBrandEvent(
                        'brand_product_click',
                        { brand: brand.slug, productSlug: p.slug },
                        { consentGranted }
                      )
                    }
                  }}
                >
                  <ProductCard product={p} theme="light" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
