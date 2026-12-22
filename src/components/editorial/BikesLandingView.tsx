'use client'

import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, ArrowUpRight, Compass, ShieldCheck } from 'lucide-react'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'
import {
  BIKE_CATEGORIES,
  BIKE_CATEGORY_ORDER,
  MAIN_BIKES_EDITORIAL_ARTICLES,
  RIDE_YOUR_WAY_STYLES,
} from '@/data/bikes-editorial'
import type { StorefrontBrand, StorefrontProduct } from '@/lib/storefront/catalogue'
import type { PublishedStorefrontPageOverride } from '@/lib/storefront/merchandising'
import { EditorialBreadcrumbs } from './EditorialBreadcrumbs'
import { EditorialProductShowcase } from './EditorialProductShowcase'
import { EmptyCatalogueState } from '@/components/ui/EmptyCatalogueState'

const BIKE_CATEGORY_NAMES = new Set(['Full Suspension', 'Hardtail', 'Electric MTB'])

export function BikesLandingView({
  cmsOverride = null,
}: {
  cmsOverride?: PublishedStorefrontPageOverride | null
}) {
  const { products, brands } = useStorefrontCatalogue() as {
    products: StorefrontProduct[]
    brands: StorefrontBrand[]
  }

  // Only real bicycle products from the live catalogue
  const catalogueBikes = React.useMemo(
    () =>
      products.filter(
        (p) =>
          BIKE_CATEGORY_NAMES.has(p.category) ||
          ['full-suspension', 'hardtail', 'electric', 'downhill', 'dirt-jump', 'kids'].includes(
            p.subcategory || ''
          )
      ),
    [products]
  )

  const heroBlock = cmsOverride?.blocks?.find((b) => b.type === 'cinematic_hero' && b.visible !== false)
  const featuredBlock = cmsOverride?.blocks?.find(
    (b) => b.type === 'featured_product_showcase' && b.visible !== false
  )

  const featuredBikes = React.useMemo(() => {
    const order =
      featuredBlock?.productSlugs && featuredBlock.productSlugs.length > 0
        ? featuredBlock.productSlugs
        : [
            'enduro-carbon-pro-29',
            'summit-drive-e-mtb',
            'gravity-dh-9-factory',
            'trail-scout-hardtail-29',
            'peak-junior-trail-24',
          ]
    const bySlug = new Map(catalogueBikes.map((b) => [b.slug, b]))
    const picked = order.map((s) => bySlug.get(s)).filter(Boolean) as StorefrontProduct[]
    return picked.length > 0 ? picked : catalogueBikes.slice(0, 5)
  }, [catalogueBikes, featuredBlock])

  const heroCategories = BIKE_CATEGORY_ORDER.slice(0, 2).map((slug) => BIKE_CATEGORIES[slug])
  const secondaryCategories = BIKE_CATEGORY_ORDER.slice(2).map((slug) => BIKE_CATEGORIES[slug])

  return (
    <div className="min-h-screen bg-av-canvas text-av-ivory">
      {/* SECTION 01 — HERO */}
      <section
        aria-label="Shop Bikes Hero"
        className="relative min-h-[76svh] sm:min-h-[86svh] flex items-end overflow-hidden pt-28 pb-20 sm:pb-24"
      >
        <div className="absolute inset-0">
          <picture className="block w-full h-full">
            {(heroBlock?.mobileImageUrl || cmsOverride?.mobileHeroImageUrl) && (
              <source
                media="(max-width: 767px)"
                srcSet={heroBlock?.mobileImageUrl || cmsOverride?.mobileHeroImageUrl || '/peak-bikes-hero.png'}
              />
            )}
            <img
              src={heroBlock?.desktopImageUrl || cmsOverride?.heroImageUrl || '/peak-bikes-hero.png'}
              alt="Peak Bikes rider carving technical mountain singletrack"
              className="w-full h-full object-cover object-center"
              style={{ objectPosition: heroBlock?.focalPoint || cmsOverride?.heroFocalPoint || 'center center' }}
              fetchPriority="high"
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-[#060A14]/60 to-[#060A14]/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060A14]/90 via-[#060A14]/45 to-transparent" />
        </div>

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="mb-8">
            <EditorialBreadcrumbs
              items={[
                { label: 'Home', href: '/' },
                { label: 'Bikes' },
              ]}
            />
          </div>

          <div className="max-w-3xl">
            <p className="text-[11px] font-light uppercase tracking-[0.22em] text-av-accent mb-4">
              {heroBlock?.eyebrow || 'Peak Bikes · Specialist Bicycle Retail'}
            </p>
            <h1
              className="pb-title text-av-ivory uppercase tracking-tight"
              style={{ fontSize: 'clamp(2.8rem, 6vw, 5.4rem)' }}
            >
              {heroBlock?.heading || 'FIND YOUR NEXT RIDE.'}
            </h1>
            <p className="mt-5 text-base sm:text-lg font-light text-av-mist max-w-xl leading-relaxed">
              {heroBlock?.subheading ||
                'From technical mountain trails to open-road adventures, discover the bikes built for the way you ride.'}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href="#explore-categories"
                className="inline-flex items-center gap-3 rounded-[2px] bg-av-accent px-7 py-3.5 text-xs font-normal uppercase tracking-[0.16em] text-[#060A14] transition-colors hover:bg-[#87A88A] min-h-[46px]"
              >
                <span>EXPLORE BIKES</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/bikes/all"
                className="inline-flex items-center gap-2.5 rounded-[2px] border border-white/25 bg-[#060A14]/50 backdrop-blur-sm px-6 py-3.5 text-xs font-light uppercase tracking-[0.16em] text-av-ivory transition-colors hover:border-av-accent hover:text-av-accent min-h-[46px]"
              >
                <span>Browse All Bikes ({catalogueBikes.length})</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 — EXPLORE BY CATEGORY */}
      <section id="explore-categories" className="py-20 sm:py-28 border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
                Explore by Category
              </p>
              <h2 className="pb-section-title text-av-ivory">Five Destinations. One Standard.</h2>
            </div>
            <p className="max-w-md text-sm font-light text-av-mist leading-relaxed">
              Enter a dedicated discipline hub to compare platforms, explore geometry and sizing, and
              browse workshop-prepared builds.
            </p>
          </div>

          {/* Top Asymmetric Row (2 Large-Format Compositions) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {heroCategories.map((cat, index) => (
              <Link
                key={cat.slug}
                href={`/bikes/${cat.slug}`}
                className={`group relative block overflow-hidden rounded-[2px] border border-white/10 bg-[#060A14] ${
                  index === 0 ? 'lg:col-span-7 min-h-[400px] sm:min-h-[480px]' : 'lg:col-span-5 min-h-[380px] sm:min-h-[480px]'
                }`}
              >
                <img
                  src={cat.cardImage}
                  alt={cat.cardImageAlt}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-[#060A14]/55 to-transparent" />
                <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10">
                  <p className="text-[11px] font-light uppercase tracking-[0.18em] text-av-accent mb-2">
                    {cat.heroEyebrow}
                  </p>
                  <h3 className="text-3xl sm:text-4xl font-extralight tracking-tight text-av-ivory group-hover:text-av-accent transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-3 max-w-md text-sm font-light text-av-mist leading-relaxed">
                    {cat.cardDescription}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.16em] text-av-ivory group-hover:text-av-accent transition-colors">
                    <span>Discover {cat.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Bottom Row (3 Editorial Category Compositions) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {secondaryCategories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/bikes/${cat.slug}`}
                className="group relative block min-h-[340px] sm:min-h-[380px] overflow-hidden rounded-[2px] border border-white/10 bg-[#060A14]"
              >
                <img
                  src={cat.cardImage}
                  alt={cat.cardImageAlt}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-[#060A14]/60 to-transparent" />
                <div className="relative z-10 h-full flex flex-col justify-end p-7">
                  <p className="text-[11px] font-light uppercase tracking-[0.18em] text-av-accent mb-2">
                    {cat.heroEyebrow}
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-extralight tracking-tight text-av-ivory group-hover:text-av-accent transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-2.5 text-sm font-light text-av-mist leading-relaxed">
                    {cat.cardDescription}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.16em] text-av-ivory group-hover:text-av-accent transition-colors">
                    <span>Discover {cat.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 03 — FEATURED BIKES OR EMPTY STATE */}
      {featuredBikes.length === 0 ? (
        <EmptyCatalogueState theme="dark" />
      ) : (
        <EditorialProductShowcase
          products={featuredBikes}
          eyebrow="Live Workshop Catalogue"
          heading="Featured Bikes"
          subheading="Selected builds currently in stock and prepared to our 42-point Cytech Pre-Delivery Inspection standard."
          viewAllHref="/bikes/all"
          viewAllLabel="View All Bikes"
        />
      )}

      {/* SECTION 04 — RIDE YOUR WAY */}
      <section className="py-20 sm:py-28 border-t border-white/10 bg-[#060A14]/50">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
                Ride Your Way
              </p>
              <h2 className="pb-section-title text-av-ivory">Discovery by Discipline</h2>
            </div>
            <p className="max-w-md text-sm font-light text-av-mist leading-relaxed">
              Every riding style below links directly to builds currently supported in the Peak Bikes
              catalogue.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {RIDE_YOUR_WAY_STYLES.map((style) => (
              <Link
                key={style.id}
                href={style.href}
                className="group relative flex flex-col justify-end min-h-[280px] overflow-hidden rounded-[2px] border border-white/10 bg-[#111A2E]"
              >
                <img
                  src={style.image}
                  alt={style.imageAlt}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-[#060A14]/65 to-[#060A14]/15" />
                <div className="relative z-10 p-6">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-light uppercase tracking-[0.16em] text-av-accent">
                      {style.eyebrow}
                    </span>
                    <span className="text-[11px] font-light text-av-mist">{style.stat}</span>
                  </div>
                  <h3 className="text-xl font-light text-av-ivory group-hover:text-av-accent transition-colors">
                    {style.title}
                  </h3>
                  <p className="mt-2 text-xs font-light text-av-mist leading-relaxed">
                    {style.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 05 — FEATURED BRANDS */}
      <section className="py-20 sm:py-24 border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
                Component & Frame Partners
              </p>
              <h2 className="pb-section-title text-av-ivory">Featured Brands</h2>
            </div>
            <Link
              href="/brands"
              className="group inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.16em] text-av-accent hover:underline"
            >
              <span>Full Brand Directory</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {brands.slice(0, 12).map((brand) => (
              <Link
                key={brand.id || brand.slug}
                href={brand.url || `/brands/${brand.slug || brand.id}`}
                className="group flex flex-col justify-between p-5 rounded-[2px] border border-white/10 bg-[#111A2E]/50 hover:border-av-accent/50 hover:bg-[#111A2E] transition-colors min-h-[104px]"
              >
                {brand.logo ? (
                  <div className="h-7 flex items-center">
                    <img
                      src={brand.logo}
                      alt={`${brand.name} logo`}
                      loading="lazy"
                      className="max-h-7 w-auto max-w-[120px] object-contain opacity-90 group-hover:opacity-100 transition-opacity"
                    />
                  </div>
                ) : (
                  <span className="text-[11px] font-light uppercase tracking-[0.18em] text-av-graphite group-hover:text-av-accent transition-colors">
                    {brand.initial || brand.name.slice(0, 3).toUpperCase()}
                  </span>
                )}
                <div className="flex items-center justify-between gap-2 mt-4">
                  <span className="text-sm font-light text-av-ivory">{brand.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-av-graphite opacity-0 group-hover:opacity-100 group-hover:text-av-accent transition-opacity" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 06 — EDITORIAL */}
      <section className="py-20 sm:py-28 border-t border-white/10 bg-[#060A14]/50">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="max-w-2xl mb-12">
            <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
              Peak Bikes Journal & Guides
            </p>
            <h2 className="pb-section-title text-av-ivory">Buying Guidance & Workshop Standards</h2>
            <p className="mt-3 text-sm sm:text-base font-light text-av-mist leading-relaxed">
              Practical resources from our technical team to help you size your frame, understand
              suspension, and plan your purchase.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {MAIN_BIKES_EDITORIAL_ARTICLES.map((article) => (
              <Link
                key={article.title}
                href={article.href}
                className="group flex flex-col justify-between p-6 sm:p-7 rounded-[2px] border border-white/10 bg-[#111A2E]/40 hover:border-av-accent/40 hover:bg-[#111A2E]/80 transition-colors"
              >
                <div>
                  <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-accent mb-3">
                    {article.eyebrow}
                  </p>
                  <h3 className="text-lg font-light text-av-ivory group-hover:text-av-accent transition-colors leading-snug">
                    {article.title}
                  </h3>
                  <p className="mt-3 text-sm font-light text-av-mist leading-relaxed">
                    {article.description}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.14em] text-av-ivory group-hover:text-av-accent transition-colors">
                  <span>{article.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 07 — FINAL CTA */}
      <section className="py-24 sm:py-32 border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border border-white/10 bg-[#111A2E]/60 p-8 sm:p-12 lg:p-16 rounded-[2px]">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-4">
                <Compass className="h-3.5 w-3.5" />
                <span>Ready to Filter & Compare?</span>
              </div>
              <h2 className="pb-title text-3xl sm:text-5xl text-av-ivory uppercase">
                Explore the Complete Peak Bikes Catalogue
              </h2>
              <p className="mt-4 text-sm sm:text-base font-light text-av-mist max-w-2xl leading-relaxed">
                Filter every available build by wheel size, suspension travel, frame material, brand,
                and live UK stock — backed by our 42-point Cytech Pre-Delivery Inspection.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
              <Link
                href="/bikes/all"
                className="inline-flex items-center justify-center gap-2.5 rounded-[2px] bg-av-accent px-7 py-4 text-xs font-normal uppercase tracking-[0.16em] text-[#060A14] hover:bg-[#87A88A] transition-colors min-h-[48px] w-full sm:w-auto lg:w-full"
              >
                <span>Shop All Bikes</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/info/help"
                className="inline-flex items-center justify-center gap-2 rounded-[2px] border border-white/20 px-7 py-4 text-xs font-light uppercase tracking-[0.16em] text-av-ivory hover:border-av-accent hover:text-av-accent transition-colors min-h-[48px] w-full sm:w-auto lg:w-full"
              >
                <ShieldCheck className="h-4 w-4 text-av-accent" />
                <span>Speak to Workshop</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
