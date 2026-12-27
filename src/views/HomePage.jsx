"use client"

import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/lib/next-link'
import CinematicHero from '../components/hero/CinematicHero.jsx'
import BrandBar from '../components/sections/BrandBar.jsx'
import NewsletterBanner from '../components/sections/NewsletterBanner.jsx'
import ProductCard from '../components/ui/ProductCard.jsx'
import { ConceptLabel } from '../components/ui/ConceptLabel'
import { MEDIA_REGISTRY } from '../data/media'
import { formatServiceDuration, formatServicePrice } from '../lib/services/shared'
import { Photo } from '@/components/ui/Photo'
import { BuildBand, CatalogueSoon, ComponentsBand, EquipmentCards, MobileSection, PlatformGrid, Ribbon, RiderResources, RidingGrid, WhyShop } from '../components/sections/HomeSections'

function SectionHeading({ eyebrow, title, href, linkText, dark = false }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        {eyebrow && <p className={`eyebrow mb-2 ${dark ? '!text-brand-light' : ''}`}>{eyebrow}</p>}
        <h2 className={`title-section ${dark ? 'text-white' : 'text-ink'}`}>{title}</h2>
      </div>
      <Link
        to={href}
        className={`inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline ${dark ? 'text-white' : 'text-brand'}`}
      >
        {linkText} <ArrowRight size={16} />
      </Link>
    </div>
  )
}

function WorkshopSection({ plans, nextSlot }) {
  const image = MEDIA_REGISTRY.workshopHero
  return (
    <section aria-label="Workshop" className="bg-night text-on-dark">
      <div className="grid lg:grid-cols-2">
        <div className="relative">
          <Photo
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            className="h-56 w-full object-cover object-right sm:h-80 lg:h-full"
            sizes="(max-width: 1023px) 100vw, 50vw"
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
                    to={`/services/workshop-booking?service=${encodeURIComponent(plan.slug)}`}
                    className="group flex items-center justify-between gap-6 py-4"
                  >
                    <span>
                      <span className="block text-lg font-medium text-white group-hover:underline">{plan.name}</span>
                      <span className="block text-sm text-on-dark-soft">{formatServiceDuration(plan)}, parts extra</span>
                    </span>
                    <span className="text-right text-base font-semibold text-white">
                      {formatServicePrice(plan)}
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

export default function HomePage({ plans = [], nextSlot = null, mobileLive = false, featured = [], shopOpen = true }) {
  return (
    <div className="bg-page text-ink">
      <CinematicHero />

      <RidingGrid />
      <PlatformGrid />

      {featured.length > 0 ? (
        <section aria-label="In the shop" className="wrap py-14 lg:py-24">
          <SectionHeading eyebrow="Live catalogue" title="In the shop now" href="/shop" linkText="See all products" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : (
        shopOpen && <CatalogueSoon message="Our online shop opens soon. In the meantime, look around, plan a build, or see what the workshop does." />
      )}

      <ComponentsBand />
      <EquipmentCards />
      <BrandBar />
      <BuildBand />

      <WorkshopSection plans={plans} nextSlot={nextSlot} />

      <MobileSection live={mobileLive} />
      <RiderResources />
      <WhyShop />
      <Ribbon />
      <NewsletterBanner />
    </div>
  )
}
