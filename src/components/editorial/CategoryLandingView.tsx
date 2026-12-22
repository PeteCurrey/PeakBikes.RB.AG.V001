'use client'

import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, ArrowUpRight, BatteryCharging, Compass, Mountain, Ruler, ShieldCheck, Wind } from 'lucide-react'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'
import { BIKE_CATEGORIES, BIKE_CATEGORY_ORDER, type BikeCategorySlug } from '@/data/bikes-editorial'
import type { StorefrontBrand, StorefrontProduct } from '@/lib/storefront/catalogue'
import type { PublishedStorefrontPageOverride } from '@/lib/storefront/merchandising'
import { EditorialBreadcrumbs } from './EditorialBreadcrumbs'
import { EditorialProductShowcase } from './EditorialProductShowcase'

interface CategoryLandingViewProps {
  slug: BikeCategorySlug
  cmsOverride?: PublishedStorefrontPageOverride | null
}

function CategoryDisciplineModule({
  slug,
  catalogueBikes,
}: {
  slug: BikeCategorySlug
  catalogueBikes: StorefrontProduct[]
}) {
  const [activePlatform, setActivePlatform] = React.useState<'full-suspension' | 'hardtail' | 'downhill'>('full-suspension')

  if (slug === 'mountain') {
    const platforms = {
      'full-suspension': {
        label: 'Full Suspension (160mm)',
        headline: 'Enduro & All-Mountain Control',
        copy: 'Active rear linkage keeps the rear wheel glued over braking bumps, roots, and steep rock gardens while preserving pedalling support on long climbs.',
        specs: ['160mm Rear / Front Travel', '29" Rollover Wheels', 'High-Modulus Carbon'],
        href: '/bikes/full-suspension',
        cta: 'Browse Full Suspension',
        count: catalogueBikes.filter((b) => b.category === 'Full Suspension' && b.subcategory !== 'downhill').length,
      },
      hardtail: {
        label: 'Hardtail (140mm)',
        headline: 'Pure Singletrack Efficiency',
        copy: 'Direct rear-triangle feedback, lower weight, and minimal pivot maintenance make a progressive 140mm hardtail unbeatable for year-round UK trails.',
        specs: ['140mm Trail Fork', '29" Trail Geometry', '6061-T6 Alloy Chassis'],
        href: '/bikes/hardtail',
        cta: 'Browse Hardtail MTBs',
        count: catalogueBikes.filter((b) => b.category === 'Hardtail').length,
      },
      downhill: {
        label: 'Downhill (200mm)',
        headline: 'World Cup Dual-Crown Gravity',
        copy: 'Built exclusively for uplift days, bike parks, and steep timed descents where 200mm of travel and Mullet agility take priority.',
        specs: ['200mm Dual-Crown', 'Mullet (29" / 27.5")', 'Carbon Gravity Frame'],
        href: '/bikes/downhill',
        cta: 'Browse Downhill Bikes',
        count: catalogueBikes.filter((b) => b.subcategory === 'downhill').length,
      },
    }
    const current = platforms[activePlatform]

    return (
      <section className="py-20 sm:py-24 border-t border-white/10 bg-[#060A14]/50">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
                Shop by Suspension Type
              </p>
              <h2 className="pb-section-title text-av-ivory">Match Chassis to Terrain</h2>
            </div>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Suspension platform">
              {(Object.keys(platforms) as Array<keyof typeof platforms>).map((key) => {
                const active = activePlatform === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActivePlatform(key)}
                    className={`rounded-[2px] border px-4 py-2.5 text-xs font-light uppercase tracking-[0.12em] transition-colors min-h-[44px] ${
                      active
                        ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                        : 'border-white/15 bg-white/[0.02] text-av-mist hover:border-white/30 hover:text-av-ivory'
                    }`}
                  >
                    {platforms[key].label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-white/10 bg-[#111A2E]/60 p-7 sm:p-10 rounded-[2px]">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-light uppercase tracking-[0.18em] text-av-accent mb-2">
                {current.count} {current.count === 1 ? 'Build' : 'Builds'} in Catalogue
              </p>
              <h3 className="text-2xl sm:text-3xl font-extralight text-av-ivory">{current.headline}</h3>
              <p className="mt-4 text-sm sm:text-base font-light text-av-mist leading-relaxed max-w-2xl">
                {current.copy}
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                {current.specs.map((spec) => (
                  <span
                    key={spec}
                    className="rounded-[2px] border border-white/10 bg-[#060A14]/70 px-3 py-1.5 text-xs font-light text-av-mist"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>
            <div className="lg:col-span-5 flex lg:justify-end">
              <Link
                href={current.href}
                className="inline-flex items-center justify-center gap-2.5 rounded-[2px] bg-av-accent px-6 py-3.5 text-xs font-normal uppercase tracking-[0.14em] text-[#060A14] hover:bg-[#5EEAD4] transition-colors min-h-[46px]"
              >
                <span>{current.cta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (slug === 'electric') {
    const emtb = catalogueBikes.find((b) => b.category === 'Electric MTB' || b.subcategory === 'electric')
    const motorSpec = emtb?.specs?.['Motor'] || 'Shimano EP801, 85Nm peak torque'
    const batterySpec = emtb?.specs?.['Battery'] || 'Peak Core 720Wh removable battery'
    const travelVal = emtb?.travel || '170mm'
    const wheelVal = emtb?.wheelSize || 'Mullet (29/27.5")'

    const metrics = [
      { label: 'Motor Drive', value: motorSpec.includes('85Nm') ? '85 Nm' : 'EP801', detail: motorSpec },
      { label: 'Battery System', value: batterySpec.includes('720Wh') ? '720 Wh' : 'Integrated', detail: batterySpec },
      { label: 'Suspension Travel', value: travelVal, detail: emtb?.specs?.['Fork'] || 'Enduro-tuned front & rear suspension' },
      { label: 'Wheel Format', value: wheelVal.startsWith('Mullet') ? 'Mullet' : wheelVal, detail: wheelVal },
    ]
    return (
      <section className="py-20 sm:py-24 border-t border-white/10 bg-[#060A14]/50">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-2 text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
            <BatteryCharging className="h-4 w-4" />
            <span>{emtb ? `${emtb.name} · Verified Spec` : 'e-MTB Drive Architecture'}</span>
          </div>
          <h2 className="pb-section-title text-av-ivory mb-10">Power Delivery & Chassis Spec</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {metrics.map((m) => (
              <div key={m.label} className="border border-white/10 bg-[#111A2E]/60 p-6 rounded-[2px]">
                <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite">{m.label}</p>
                <p className="mt-3 text-3xl sm:text-4xl font-extralight text-av-accent tabular-nums">{m.value}</p>
                <p className="mt-3 text-xs font-light text-av-mist leading-relaxed">{m.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (slug === 'kids') {
    const stages = [
      { wheel: '24" Youth Trail', height: 'General guidance: ~130cm–150cm', age: 'In Stock · £699', focus: 'Peak Junior Trail 24": 100mm SR Suntour XCR32 Air fork, Shimano MT200 hydraulic brakes, 10.8 kg.', href: '/bikes/all?subcat=kids' },
      { wheel: '26" Dirt Jump', height: 'Next-step teen & pumptrack build', age: 'In Stock · £1,199', focus: 'Peak Slopestyle DJ-26: 100mm Manitou Circus Expert fork, singlespeed drivetrain, 11.4 kg.', href: '/bikes/dirt-jump' },
      { wheel: 'Helmets & Protection', height: 'Trail & Full-Face Safety', age: 'Essential Kit', focus: 'MIPS-equipped helmets and flexible D3O knee and elbow protection.', href: '/helmets' },
    ]
    return (
      <section className="py-20 sm:py-24 border-t border-white/10 bg-[#060A14]/50">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-2 text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
            <Ruler className="h-4 w-4" />
            <span>Youth Sizing & Progression</span>
          </div>
          <h2 className="pb-section-title text-av-ivory mb-10">Fit by Rider Height & Stage</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {stages.map((s) => (
              <Link
                key={s.wheel}
                href={s.href}
                className="group border border-white/10 bg-[#111A2E]/60 p-7 rounded-[2px] hover:border-av-accent/50 transition-colors flex flex-col justify-between"
              >
                <div>
                  <span className="text-[11px] font-light uppercase tracking-[0.16em] text-av-accent">{s.age}</span>
                  <h3 className="mt-2 text-2xl font-extralight text-av-ivory group-hover:text-av-accent transition-colors">
                    {s.wheel}
                  </h3>
                  <p className="mt-1 text-xs font-light text-av-graphite">Rider Height: {s.height}</p>
                  <p className="mt-4 text-sm font-light text-av-mist leading-relaxed">{s.focus}</p>
                </div>
                <span className="mt-6 inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.14em] text-av-ivory group-hover:text-av-accent">
                  <span>Explore</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (slug === 'road' || slug === 'gravel') {
    const isRoad = slug === 'road'
    const matrix = isRoad
      ? [
          { title: 'Endurance Tarmac', ratio: 'Higher Stack · 32mm+ Tyres', note: 'Built for 100km+ sportives and rough British B-roads.' },
          { title: 'Aero Race', ratio: 'Low Drag · Integrated Cockpit', note: 'Maximised speed on flat and rolling group rides.' },
          { title: 'Alpine Climbing', ratio: 'Compact 50/34T · Light Layup', note: 'Responsive acceleration when gradients hit double digits.' },
        ]
      : [
          { title: 'Fast All-Road', ratio: '40–45mm Slick/File Tread', note: 'High average speed across tarmac, towpaths, and hardpack.' },
          { title: 'UK Bridleway', ratio: '45–50mm Tubeless Knobby', note: 'Confidence in wet mud, flint tracks, and loose limestone.' },
          { title: 'Technical Trail', ratio: '140mm Trail Hardtail', note: 'In stock now for riders tackling rocky moorland singletrack.' },
        ]
    return (
      <section className="py-20 sm:py-24 border-t border-white/10 bg-[#060A14]/50">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-2 text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
            {isRoad ? <Wind className="h-4 w-4" /> : <Compass className="h-4 w-4" />}
            <span>{isRoad ? 'Tarmac Setup Matrix' : 'Mixed-Surface Setup Matrix'}</span>
          </div>
          <h2 className="pb-section-title text-av-ivory mb-10">
            {isRoad ? 'Geometry & Gearing by Discipline' : 'Tyre Volume & Terrain Matching'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {matrix.map((row) => (
              <div key={row.title} className="border border-white/10 bg-[#111A2E]/60 p-7 rounded-[2px]">
                <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-accent">{row.ratio}</p>
                <h3 className="mt-2 text-xl font-light text-av-ivory">{row.title}</h3>
                <p className="mt-3 text-sm font-light text-av-mist leading-relaxed">{row.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return null
}

export function CategoryLandingView({ slug, cmsOverride = null }: CategoryLandingViewProps) {
  const config = BIKE_CATEGORIES[slug]
  const heroBlock = cmsOverride?.blocks?.find((b) => b.type === 'cinematic_hero' && b.visible !== false)
  const featuredBlock = cmsOverride?.blocks?.find(
    (b) => b.type === 'featured_product_showcase' && b.visible !== false
  )
  const { products, brands } = useStorefrontCatalogue() as {
    products: StorefrontProduct[]
    brands: StorefrontBrand[]
  }

  const catalogueBikes = React.useMemo(
    () =>
      products.filter(
        (p) =>
          ['Full Suspension', 'Hardtail', 'Electric MTB'].includes(p.category) ||
          ['full-suspension', 'hardtail', 'electric', 'downhill', 'dirt-jump', 'kids', 'road', 'gravel'].includes(
            p.subcategory || ''
          )
      ),
    [products]
  )

  const featuredProducts = React.useMemo(() => {
    const bySlug = new Map(catalogueBikes.map((p) => [p.slug, p]))
    const targetSlugs =
      featuredBlock?.productSlugs && featuredBlock.productSlugs.length > 0
        ? featuredBlock.productSlugs
        : config.featuredSlugs
    const explicit = targetSlugs
      .map((s) => bySlug.get(s))
      .filter(Boolean) as StorefrontProduct[]
    if (explicit.length > 0) return explicit

    // Dynamic fallback for future Supabase additions in road/gravel/etc.
    return catalogueBikes.filter(
      (p) =>
        p.subcategory === slug ||
        p.category.toLowerCase().includes(slug)
    )
  }, [catalogueBikes, config.featuredSlugs, featuredBlock, slug])

  const categoryBrands = React.useMemo(() => {
    const wanted = new Set(config.brandIds)
    const matched = brands.filter((b) => wanted.has(b.id) || wanted.has(b.slug))
    return matched.length > 0 ? matched : brands.slice(0, 6)
  }, [brands, config.brandIds])

  const siblingCategories = BIKE_CATEGORY_ORDER.filter((s) => s !== slug).map((s) => BIKE_CATEGORIES[s])

  return (
    <div className="min-h-screen bg-av-canvas text-av-ivory">
      {/* 1. CATEGORY HERO */}
      <section
        aria-label={`${config.name} Hero`}
        className="relative min-h-[74svh] sm:min-h-[82svh] flex items-end overflow-hidden pt-28 pb-20 sm:pb-24"
      >
        <div className="absolute inset-0">
          <picture className="block w-full h-full">
            {(heroBlock?.mobileImageUrl || cmsOverride?.mobileHeroImageUrl) && (
              <source
                media="(max-width: 767px)"
                srcSet={heroBlock?.mobileImageUrl || cmsOverride?.mobileHeroImageUrl || config.heroImage}
              />
            )}
            <img
              src={heroBlock?.desktopImageUrl || cmsOverride?.heroImageUrl || config.heroImage}
              alt={config.heroImageAlt}
              className="w-full h-full object-cover object-center"
              style={{ objectPosition: heroBlock?.focalPoint || cmsOverride?.heroFocalPoint || 'center center' }}
              fetchPriority="high"
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-[#060A14]/65 to-[#060A14]/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060A14]/90 via-[#060A14]/50 to-transparent" />
        </div>

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="mb-8">
            <EditorialBreadcrumbs
              items={[
                { label: 'Home', href: '/' },
                { label: 'Bikes', href: '/bikes' },
                { label: config.name },
              ]}
            />
          </div>

          <div className="max-w-3xl">
            <p className="text-[11px] font-light uppercase tracking-[0.22em] text-av-accent mb-4">
              {heroBlock?.eyebrow || config.heroEyebrow}
            </p>
            <h1
              className="pb-title text-av-ivory uppercase tracking-tight"
              style={{ fontSize: 'clamp(2.7rem, 5.8vw, 5.2rem)' }}
            >
              {heroBlock?.heading || config.heroHeadline}
            </h1>
            <p className="mt-5 text-base sm:text-lg font-light text-av-mist max-w-xl leading-relaxed">
              {heroBlock?.subheading || config.heroCopy}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href={config.catalogueHref}
                className="inline-flex items-center gap-3 rounded-[2px] bg-av-accent px-7 py-3.5 text-xs font-normal uppercase tracking-[0.16em] text-[#060A14] hover:bg-[#5EEAD4] transition-colors min-h-[46px]"
              >
                <span>{config.catalogueCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#buying-guide"
                className="inline-flex items-center gap-2 rounded-[2px] border border-white/25 bg-[#060A14]/50 backdrop-blur-sm px-6 py-3.5 text-xs font-light uppercase tracking-[0.16em] text-av-ivory hover:border-av-accent hover:text-av-accent transition-colors min-h-[46px]"
              >
                <span>Buying Guide</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EDITORIAL INTRODUCTION */}
      <section className="py-20 sm:py-24 border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
                {config.editorialIntro.eyebrow}
              </p>
              <h2 className="text-3xl sm:text-4xl font-extralight tracking-tight text-av-ivory leading-tight">
                {config.editorialIntro.heading}
              </h2>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-base sm:text-lg font-light text-av-ivory leading-relaxed">
                {config.editorialIntro.lead}
              </p>
              <p className="text-sm sm:text-base font-light text-av-mist leading-relaxed">
                {config.editorialIntro.body}
              </p>
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/10">
                {config.editorialIntro.highlights.map((h) => (
                  <div key={h.label}>
                    <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite">
                      {h.label}
                    </p>
                    <p className="mt-1 text-sm font-light text-av-ivory">{h.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. EXPLORE SUBCATEGORIES / DISCIPLINES */}
      <section className="py-20 sm:py-24 border-t border-white/10 bg-[#060A14]/40">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="mb-12">
            <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
              Disciplines & Subcategories
            </p>
            <h2 className="pb-section-title text-av-ivory">Explore {config.name}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {config.subcategories.map((sub) => (
              <Link
                key={sub.slug}
                href={sub.href}
                className="group flex flex-col border border-white/10 bg-[#111A2E]/60 rounded-[2px] overflow-hidden hover:border-av-accent/50 transition-colors"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#060A14]">
                  <img
                    src={sub.image}
                    alt={sub.imageAlt}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060A14]/85 via-transparent to-transparent" />
                  {sub.specs && (
                    <span className="absolute bottom-3 left-4 text-[11px] font-light uppercase tracking-[0.14em] text-av-accent">
                      {sub.specs}
                    </span>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite mb-1.5">
                      {sub.eyebrow}
                    </p>
                    <h3 className="text-xl font-light text-av-ivory group-hover:text-av-accent transition-colors">
                      {sub.title}
                    </h3>
                    <p className="mt-2.5 text-sm font-light text-av-mist leading-relaxed">
                      {sub.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.14em] text-av-ivory group-hover:text-av-accent">
                    <span>{sub.href.startsWith('/info/') ? 'Read Guide' : 'Explore'}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FEATURED PRODUCTS (OR TRANSPARENT WORKSHOP ALLOCATION NOTICE) */}
      {featuredProducts.length > 0 ? (
        <EditorialProductShowcase
          products={featuredProducts}
          eyebrow={`${config.name} · Live Catalogue`}
          heading={`Featured ${config.name}`}
          subheading="Actual in-stock builds prepared by our Cytech workshop team."
          viewAllHref={config.catalogueHref}
          viewAllLabel={config.catalogueCta}
        />
      ) : (
        config.emptyCatalogueNotice && (
          <section className="py-20 sm:py-24 border-t border-white/10">
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
              <div className="border border-white/10 bg-[#111A2E]/60 p-8 sm:p-12 rounded-[2px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8">
                  <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
                    {config.emptyCatalogueNotice.eyebrow}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extralight text-av-ivory">
                    {config.emptyCatalogueNotice.heading}
                  </h2>
                  <p className="mt-3 text-sm sm:text-base font-light text-av-mist leading-relaxed max-w-2xl">
                    {config.emptyCatalogueNotice.body}
                  </p>
                </div>
                <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                  <Link
                    href={config.emptyCatalogueNotice.primaryCta.href}
                    className="inline-flex items-center justify-center gap-2 rounded-[2px] bg-av-accent px-6 py-3.5 text-xs font-normal uppercase tracking-[0.14em] text-[#060A14] hover:bg-[#5EEAD4] transition-colors min-h-[44px]"
                  >
                    <span>{config.emptyCatalogueNotice.primaryCta.label}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={config.emptyCatalogueNotice.secondaryCta.href}
                    className="inline-flex items-center justify-center gap-2 rounded-[2px] border border-white/20 px-6 py-3.5 text-xs font-light uppercase tracking-[0.14em] text-av-ivory hover:border-av-accent hover:text-av-accent transition-colors min-h-[44px]"
                  >
                    <span>{config.emptyCatalogueNotice.secondaryCta.label}</span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )
      )}

      {/* 5. PURPOSE-DESIGNED CATEGORY ARCHITECTURE MODULE */}
      <CategoryDisciplineModule slug={slug} catalogueBikes={catalogueBikes} />

      {/* 6. FEATURED BRANDS */}
      <section className="py-20 sm:py-24 border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
                Trusted Partners
              </p>
              <h2 className="pb-section-title text-av-ivory">Featured {config.name} Brands</h2>
            </div>
            <Link
              href="/brands"
              className="inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.14em] text-av-accent hover:underline"
            >
              <span>All Brands</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categoryBrands.map((brand) => (
              <Link
                key={brand.id || brand.slug}
                href={brand.url || `/brands/${brand.slug || brand.id}`}
                className="group flex flex-col justify-between p-5 rounded-[2px] border border-white/10 bg-[#111A2E]/40 hover:border-av-accent/50 transition-colors min-h-[100px]"
              >
                <span className="text-[11px] font-light uppercase tracking-[0.16em] text-av-graphite group-hover:text-av-accent">
                  {brand.initial || brand.name.slice(0, 3).toUpperCase()}
                </span>
                <div className="flex items-center justify-between gap-2 mt-4">
                  <span className="text-sm font-light text-av-ivory">{brand.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-av-graphite opacity-0 group-hover:opacity-100 group-hover:text-av-accent" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. BUYING GUIDE */}
      <section id="buying-guide" className="py-20 sm:py-28 border-t border-white/10 bg-[#060A14]/50">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="max-w-2xl mb-12">
            <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
              {config.buyingGuide.eyebrow}
            </p>
            <h2 className="pb-section-title text-av-ivory">{config.buyingGuide.heading}</h2>
            <p className="mt-3 text-sm sm:text-base font-light text-av-mist leading-relaxed">
              {config.buyingGuide.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {config.buyingGuide.pillars.map((pillar) => (
              <div
                key={pillar.number}
                className="border border-white/10 bg-[#111A2E]/50 p-7 sm:p-8 rounded-[2px]"
              >
                <span className="text-xs font-light uppercase tracking-[0.2em] text-av-accent">
                  {pillar.number}
                </span>
                <h3 className="mt-2 text-xl font-light text-av-ivory">{pillar.title}</h3>
                <p className="mt-1 text-xs font-light uppercase tracking-[0.12em] text-av-graphite">
                  {pillar.summary}
                </p>
                <p className="mt-4 text-sm font-light text-av-mist leading-relaxed">
                  {pillar.detail}
                </p>
                {pillar.linkHref && pillar.linkLabel && (
                  <Link
                    href={pillar.linkHref}
                    className="mt-5 inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.14em] text-av-accent hover:underline"
                  >
                    <span>{pillar.linkLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. RELATED EDITORIAL CONTENT */}
      <section className="py-20 sm:py-24 border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="mb-10">
            <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-3">
              Further Reading
            </p>
            <h2 className="pb-section-title text-av-ivory">Guides & Workshop Resources</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {config.editorialLinks.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group flex flex-col justify-between p-7 border border-white/10 bg-[#111A2E]/40 hover:border-av-accent/40 rounded-[2px] transition-colors"
              >
                <div>
                  <p className="text-[11px] font-light uppercase tracking-[0.16em] text-av-accent mb-2">
                    {item.eyebrow}
                  </p>
                  <h3 className="text-lg font-light text-av-ivory group-hover:text-av-accent transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm font-light text-av-mist leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-2 text-xs font-light uppercase tracking-[0.14em] text-av-ivory group-hover:text-av-accent">
                  <span>{item.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. BROWSE ALL CTA + OTHER CATEGORIES */}
      <section className="py-20 sm:py-24 border-t border-white/10 bg-[#060A14]/60">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-12">
          <div className="border border-white/10 bg-[#111A2E]/60 p-8 sm:p-12 rounded-[2px] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-light uppercase tracking-[0.2em] text-av-accent mb-2">
                <Mountain className="h-3.5 w-3.5" />
                <span>Ready to Compare Specs?</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extralight text-av-ivory">
                {config.catalogueCta}
              </h2>
              <p className="mt-2 text-sm font-light text-av-mist max-w-xl">
                Filter by wheel size, travel, frame material, brand, and live UK stock.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href={config.catalogueHref}
                className="inline-flex items-center justify-center gap-2.5 rounded-[2px] bg-av-accent px-7 py-4 text-xs font-normal uppercase tracking-[0.16em] text-[#060A14] hover:bg-[#5EEAD4] transition-colors min-h-[46px]"
              >
                <span>{config.catalogueCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/info/help"
                className="inline-flex items-center justify-center gap-2 rounded-[2px] border border-white/20 px-6 py-4 text-xs font-light uppercase tracking-[0.16em] text-av-ivory hover:border-av-accent hover:text-av-accent transition-colors min-h-[46px]"
              >
                <ShieldCheck className="h-4 w-4 text-av-accent" />
                <span>Cytech Advice</span>
              </Link>
            </div>
          </div>

          {/* Explore Other Categories */}
          <div>
            <p className="text-[11px] font-light uppercase tracking-[0.2em] text-av-graphite mb-4">
              Explore Other Bike Categories
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {siblingCategories.map((sib) => (
                <Link
                  key={sib.slug}
                  href={`/bikes/${sib.slug}`}
                  className="group flex items-center justify-between p-4 rounded-[2px] border border-white/10 bg-[#111A2E]/30 hover:border-av-accent/50 transition-colors min-h-[56px]"
                >
                  <span className="text-sm font-light text-av-ivory group-hover:text-av-accent transition-colors">
                    {sib.name}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-av-graphite group-hover:text-av-accent transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
