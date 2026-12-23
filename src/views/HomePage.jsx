"use client"

import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/lib/next-link'
import CinematicHero from '../components/hero/CinematicHero.jsx'
import BrandBar from '../components/sections/BrandBar.jsx'
import NewsletterBanner from '../components/sections/NewsletterBanner.jsx'
import ProductCard from '../components/ui/ProductCard.jsx'
import { ConceptLabel } from '../components/ui/ConceptLabel'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'
import { MEDIA_REGISTRY } from '../data/media'
import { formatServiceDuration, formatServicePrice } from '../lib/services/shared'

const CATEGORIES = [
  { title: 'Bikes', detail: 'Mountain, road, gravel, electric and kids', href: '/bikes', media: MEDIA_REGISTRY.ridingExperience, large: true },
  { title: 'Components', detail: 'Suspension, brakes, gears, wheels and tyres', href: '/components', media: MEDIA_REGISTRY.componentsDetail, large: true },
  { title: 'Helmets and protection', detail: 'Helmets, pads and body armour', href: '/helmets' },
  { title: 'Clothing', detail: 'Jackets, shorts, shoes and gloves', href: '/clothing' },
  { title: 'Accessories', detail: 'Lights, tools, packs and bike care', href: '/accessories' },
]

const BIKE_TYPES = [
  { label: 'Mountain', href: '/bikes/mountain' },
  { label: 'Road', href: '/bikes/road' },
  { label: 'Gravel', href: '/bikes/gravel' },
  { label: 'Electric', href: '/bikes/electric' },
  { label: 'Kids', href: '/bikes/kids' },
]

function SectionHeading({ title, href, linkText, dark = false }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <h2 className={`title-section ${dark ? 'text-white' : 'text-ink'}`}>{title}</h2>
      <Link
        to={href}
        className={`inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline ${dark ? 'text-white' : 'text-brand'}`}
      >
        {linkText} <ArrowRight size={16} />
      </Link>
    </div>
  )
}

function CategoryTile({ category }) {
  if (!category.media) {
    return (
      <Link to={category.href} className="group flex items-center justify-between gap-4 rounded border border-line bg-surface p-5 transition-colors hover:border-ink lg:p-6">
        <span>
          <span className="block text-lg font-medium text-ink group-hover:text-brand">{category.title}</span>
          <span className="mt-0.5 block text-sm text-muted">{category.detail}</span>
        </span>
        <ArrowRight size={18} className="flex-shrink-0 text-brand" />
      </Link>
    )
  }
  return (
    <Link to={category.href} className="img-zoom group relative col-span-full flex min-h-[220px] items-end overflow-hidden rounded bg-night sm:min-h-[340px] lg:col-span-3 lg:min-h-[420px]">
      <img
        src={category.media.src}
        alt=""
        width={category.media.width}
        height={category.media.height}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/25 to-transparent" />
      <span className="relative p-5 sm:p-8">
        <span className="block text-2xl font-medium text-white sm:text-3xl">{category.title}</span>
        <span className="mt-1 block text-base text-on-dark">{category.detail}</span>
      </span>
    </Link>
  )
}

function WorkshopSection({ plans, nextSlot }) {
  const image = MEDIA_REGISTRY.workshopHero
  return (
    <section aria-label="Workshop" className="bg-night text-on-dark">
      <div className="grid lg:grid-cols-2">
        <div className="relative">
          <img
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            loading="lazy"
            className="h-56 w-full object-cover object-right sm:h-80 lg:h-full"
          />
          {image.isConceptVisualisation && <ConceptLabel />}
        </div>
        <div className="px-5 py-12 sm:px-8 lg:px-16 lg:py-20 xl:pr-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))]">
          <SectionHeading title="Our Chesterfield workshop" href="/services" linkText="See the workshop" dark />
          <p className="max-w-xl text-base text-on-dark-soft">
            Services and repairs, booked online. Parts are priced separately, and we ask you before we do any extra work.
          </p>

          {plans.length > 0 && (
            <ul className="mt-8 divide-y divide-white/15 border-y border-white/15">
              {plans.map((plan) => (
                <li key={plan.slug}>
                  <Link
                    to={`/services/workshop-booking?plan=${encodeURIComponent(plan.slug)}`}
                    className="group flex items-center justify-between gap-6 py-4"
                  >
                    <span>
                      <span className="block text-lg font-medium text-white group-hover:underline">{plan.name}</span>
                      {plan.isDurationConfirmed && plan.estimatedDurationMinutes && (
                        <span className="block text-sm text-on-dark-soft">
                          {formatServiceDuration(plan.estimatedDurationMinutes, plan.isDurationConfirmed)}
                        </span>
                      )}
                    </span>
                    <span className="text-right text-base font-semibold text-white">
                      {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link to="/services/workshop-booking" className="btn btn-primary min-h-[52px] px-7 text-base">Book a service</Link>
            {nextSlot && (
              <p className="text-base text-on-dark-soft">
                Next free slot: <strong className="text-white">{nextSlot}</strong>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default function HomePage({ plans = [], nextSlot = null, mobileLive = false }) {
  const { products } = useStorefrontCatalogue()
  const featured = products.slice(0, 4)
  const van = MEDIA_REGISTRY.mobileTechnicianHome

  return (
    <div className="bg-page text-ink">
      <CinematicHero />

      <section aria-label="Shop" className="wrap py-14 lg:py-24">
        <SectionHeading title="Shop bikes and parts" href="/shop" linkText="See everything" />
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6 lg:gap-5">
          {CATEGORIES.map((category) =>
            category.media ? (
              <CategoryTile key={category.title} category={category} />
            ) : (
              <div key={category.title} className="contents lg:col-span-2 lg:grid">
                <CategoryTile category={category} />
              </div>
            )
          )}
        </div>
        <nav aria-label="Types of bike" className="mt-6 flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm font-semibold text-ink">Bikes by type</span>
          {BIKE_TYPES.map((type) => (
            <Link key={type.href} to={type.href} className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-medium hover:border-ink">
              {type.label}
            </Link>
          ))}
        </nav>
        {products.length === 0 && (
          <p className="mt-6 text-base text-body">Our online shop opens soon. The workshop is taking bookings now.</p>
        )}
      </section>

      <WorkshopSection plans={plans} nextSlot={nextSlot} />

      {featured.length > 0 && (
        <section aria-label="In the shop" className="wrap py-14 lg:py-24">
          <SectionHeading title="In the shop now" href="/shop" linkText="See all products" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {mobileLive && (
        <section aria-label="Mobile service" className="border-t border-line bg-surface">
          <div className="wrap grid items-center gap-8 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
            <div className="relative overflow-hidden rounded">
              <img src={van.src} alt={van.alt} width={van.width} height={van.height} loading="lazy" className="aspect-[16/10] w-full object-cover" />
              <ConceptLabel />
            </div>
            <div>
              <h2 className="title-section">We can come to you</h2>
              <p className="mt-4 max-w-lg text-base text-body">Mobile servicing at homes and workplaces around Chesterfield.</p>
              <Link to="/mobile-bike-shop" className="btn btn-secondary mt-6">See the mobile service</Link>
            </div>
          </div>
        </section>
      )}

      <BrandBar />
      <NewsletterBanner />
    </div>
  )
}
