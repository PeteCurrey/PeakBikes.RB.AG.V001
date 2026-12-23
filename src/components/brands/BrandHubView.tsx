'use client'

import { ConceptLabel } from '@/components/ui/ConceptLabel'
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
    <div className="bg-page text-ink pb-20">
      {/* A. Brand Hero */}
      <section className="relative min-h-[82vh] w-full flex items-center overflow-hidden bg-night">
        <img
          src={brand.heroImage}
          alt={brand.heroAlt}
          className="absolute inset-0 w-full h-full object-cover object-center"
          fetchPriority="high"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-night/95 via-night/80 to-night/40 lg:via-night/65 lg:to-night/10"
        />
        <ConceptLabel className="bottom-4 right-4" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-20 w-full">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-white mb-6">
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

          <p className="text-sm font-semibold text-white mb-3">
            {brand.tagline}
          </p>
          <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-white max-w-2xl leading-[1.04]">
            {brand.headline}
          </h1>
          <p className="text-base sm:text-lg text-on-dark-soft max-w-xl mt-5 leading-relaxed">
            {brand.intro}
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <Link
              to={`/brands/${brand.slug}/${project.slug}`}
              onClick={() =>
                trackBrandEvent('brand_cta_click', { brand: brand.slug, target: 'project-01' }, { consentGranted })
              }
              className="inline-flex items-center gap-2 rounded-[4px] bg-alkota-dark px-6 py-3.5 text-sm font-semibold text-white hover:bg-alkota-dark transition-colors"
            >
              Explore Project 01 <ArrowRight size={14} />
            </Link>
            <Link
              to={`/brands/${brand.slug}/${project.slug}/engineering`}
              onClick={() =>
                trackBrandEvent('brand_cta_click', { brand: brand.slug, target: 'engineering' }, { consentGranted })
              }
              className="btn btn-secondary"
            >
              Explore Engineering
            </Link>
            {brand.websiteUrl && (
              <a
                href={brand.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                Official {brand.name} Website <ExternalLink size={13} />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* B. Brand Philosophy */}
      <section className="bg-white border-b border-line py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-sm font-semibold text-alkota-dark">
              Engineering Philosophy
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              One Bike. No Filler Models.
            </h2>
            {brand.story.map((p, idx) => (
              <p key={idx} className="text-sm sm:text-base text-body leading-relaxed">
                {p}
              </p>
            ))}
          </div>
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-line">
              <img
                src="/images/brands/alkota/project-01/laboratory-stress-fatigue-bench.jpg"
                alt="Concept image: a design meeting with Project 01 in the background"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded-[3px] bg-night/85 px-2 py-1 text-sm text-white">Concept visualisation</span>
            </div>
          </div>
        </div>
      </section>

      {/* C. Featured Project: Project 01 */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="rounded-[4px] bg-white border border-line overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto bg-night">
              <img
                src={project.finishes[1].studioImage}
                alt={project.finishes[1].alt}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded-[3px] bg-night/85 px-2 py-1 text-sm text-white">Concept visualisation</span>
            </div>
            <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <span className="inline-block px-2.5 py-1 rounded-[3px] bg-page border border-line text-sm font-semibold text-alkota-dark">
                  {project.programmeStatus} · {project.revision}
                </span>
                <h2 className="text-3xl font-semibold text-ink">{project.name}</h2>
                <p className="text-sm text-body leading-relaxed">{project.summary}</p>
                <div className="grid grid-cols-2 gap-3 pt-2 text-sm">
                  <div className="p-3 rounded-[4px] bg-page border border-line">
                    <div className="text-muted font-semibold">Travel Target</div>
                    <div className="text-ink font-semibold mt-0.5">160 mm / 150 mm</div>
                  </div>
                  <div className="p-3 rounded-[4px] bg-page border border-line">
                    <div className="text-muted font-semibold">Wheel Platform</div>
                    <div className="text-ink font-semibold mt-0.5">29&quot; / 29&quot; Primary</div>
                  </div>
                </div>
              </div>
              <Link
                to={`/brands/${brand.slug}/${project.slug}`}
                className="btn btn-primary"
              >
                Open Project 01 Experience <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* D. Engineering Preview */}
      <section className="bg-white border-y border-line py-16">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-alkota-dark mb-1">
                R00 Development Baseline
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink">
                Engineering Architecture
              </h2>
            </div>
            <div className="flex gap-3">
              <Link
                to={`/brands/${brand.slug}/${project.slug}/engineering`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-alkota-dark hover:underline"
              >
                <Compass size={14} /> Full Engineering Overview
              </Link>
              <Link
                to={`/brands/${brand.slug}/${project.slug}/components`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-alkota"
              >
                <Wrench size={14} /> Component Architecture
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {project.specs.slice(0, 4).map((spec) => (
              <div key={spec.id} className="p-5 rounded-[4px] bg-page border border-line space-y-2">
                <div className="flex items-center justify-between text-sm font-semibold text-muted">
                  <span>{spec.category}</span>
                  <span className="text-alkota-dark">{spec.statusLabel}</span>
                </div>
                <div className="text-xl font-semibold text-ink">
                  {spec.value} {spec.unit || ''}
                </div>
                <div className="text-sm font-medium text-body">{spec.label}</div>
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
              <p className="text-sm font-semibold text-alkota-dark mb-1">
                Development Log
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink">
                ALKOTA Development Journal
              </h2>
            </div>
            <Link
              to={`/brands/${brand.slug}/journal`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-alkota-dark hover:underline"
            >
              <BookOpen size={14} /> View All Entries
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {publishedJournal.map((entry) => (
              <Link
                key={entry.id}
                to={`/brands/${brand.slug}/journal#${entry.slug}`}
                className="group rounded-[4px] bg-white border border-line overflow-hidden flex flex-col hover:border-alkota transition-colors"
              >
                <div className="aspect-[16/10] overflow-hidden bg-night">
                  <img
                    src={entry.heroImage}
                    alt={entry.heroAlt}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-alkota-dark mb-1">
                      {entry.sequence} · {entry.category} · {entry.date}
                    </div>
                    <h3 className="text-base font-semibold text-ink group-hover:text-alkota transition-colors">
                      {entry.title}
                    </h3>
                    <p className="text-sm text-body mt-1.5 line-clamp-2">{entry.summary}</p>
                  </div>
                  <span className="text-sm font-semibold text-ink inline-flex items-center gap-1">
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
        <section className="bg-white border-t border-line py-16">
          <div className="max-w-7xl mx-auto px-6 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-alkota-dark mb-1">
                  Peak Bikes Stock
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold text-ink">
                  Related Components &amp; Gear in Stock
                </h2>
              </div>
              <Link
                to="/components"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-alkota"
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
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
