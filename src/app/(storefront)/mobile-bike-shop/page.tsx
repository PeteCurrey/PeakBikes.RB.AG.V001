import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import {
  ArrowRight,
  Check,
  MapPin,
  Minus,
} from 'lucide-react'
import {
  formatServicePrice,
  getServiceCatalog,
  getServicePlans,
} from '@/lib/services/catalog'
import { getMobileServiceAreas } from '@/lib/services/areas'
import { MOBILE_WORKSHOP_MEDIA } from '@/lib/services/mobile-media'
import { MobileWorkshopImage } from '@/components/services/MobileWorkshopImage'
import { PostcodeChecker } from '@/components/services/PostcodeChecker'

export const metadata: Metadata = {
  title: 'Peak Bikes Mobile | Specialist Servicing at Your Door',
  description:
    'Professional bicycle servicing and repairs at your home or workplace across our confirmed Peak Bikes Mobile coverage area.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop' },
}

export const dynamic = 'force-dynamic'

const MOBILE_FAQS = [
  {
    q: 'What space do you need at my home or workplace?',
    a: 'A safe, flat area to park and set up a bike workstand — such as a residential driveway, quiet street bay, or workplace car park.',
  },
  {
    q: 'Are replacement parts included in mobile service plan prices?',
    a: 'No. Service plans cover mechanical labour and safety checks. Replacement wear items are quoted separately for your approval before fitting.',
  },
  {
    q: 'What happens if my bike needs workshop-only tooling?',
    a: 'Frame-facing, press-fit bottom bracket extraction, custom wheel builds, and internal-cockpit rebuilds are routed to our Chesterfield workshop.',
  },
]

export default async function MobileBikeShopHomePage() {
  const [mobilePlans, mobileServices, workshopOnlyServices, areas] = await Promise.all([
    getServicePlans('mobile'),
    getServiceCatalog({ operationMode: 'mobile_capable' }),
    getServiceCatalog({ operationMode: 'workshop_only' }),
    getMobileServiceAreas(),
  ])

  const featuredMobileServices = mobileServices.slice(0, 8)
  const mobileSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Peak Bikes Mobile Workshop',
    serviceType: 'Mobile Bicycle Servicing & Repair',
    provider: {
      '@type': 'LocalBusiness',
      name: 'Peak Bikes',
      url: 'https://peakbikes.co.uk/mobile-bike-shop',
    },
    areaServed: areas.map((a) => `${a.postcodePrefix} (${a.zoneName})`),
    url: 'https://peakbikes.co.uk/mobile-bike-shop',
  }

  return (
    <div className="bg-[#F7F7F5] text-[#17191B] pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(mobileSchema) }}
      />

      {/* 1. Cinematic Mobile Workshop Hero */}
      <section className="relative min-h-[82vh] sm:min-h-[88vh] w-full flex items-end overflow-hidden bg-[#17191B]">
        <img
          src={MOBILE_WORKSHOP_MEDIA.lifestyleHero.src}
          alt={MOBILE_WORKSHOP_MEDIA.lifestyleHero.alt}
          width={MOBILE_WORKSHOP_MEDIA.lifestyleHero.width}
          height={MOBILE_WORKSHOP_MEDIA.lifestyleHero.height}
          className="absolute inset-0 w-full h-full object-cover object-center"
          fetchPriority="high"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17191B]/92 via-[#17191B]/55 to-[#17191B]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#17191B]/90 via-transparent to-[#17191B]/40"
        />

        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-28 pb-16 sm:pb-24 w-full">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#739376] mb-4">
            Peak Bikes Mobile Workshop
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extralight tracking-tight text-white max-w-4xl leading-[1.04]">
            SPECIALIST SERVICING. AT YOUR DOOR.
          </h1>
          <p className="text-base sm:text-xl text-[#E5E5E2] font-light max-w-2xl mt-5 leading-relaxed">
            Professional bicycle servicing and repairs at your home or workplace across our confirmed Peak Bikes Mobile coverage area.
          </p>

          <div className="mt-9 flex flex-wrap gap-3.5">
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2.5 rounded-[2px] bg-[#739376] px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1020] hover:bg-[#87A88A] transition-colors"
            >
              Book Mobile Servicing
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#coverage-check"
              className="inline-flex items-center gap-2.5 rounded-[2px] border border-white/35 bg-white/10 backdrop-blur-sm px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-white/20 transition-colors"
            >
              Check Coverage
            </a>
          </div>
          <p className="mt-8 text-[11px] uppercase tracking-[0.16em] text-[#E5E5E2]/70">
            {MOBILE_WORKSHOP_MEDIA.lifestyleHero.caption}
          </p>
        </div>
      </section>

      {/* 2. How Peak Bikes Mobile Works (Alternating Image + Progression) */}
      <section className="bg-white border-b border-[#E5E5E2] py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A6B4E]">
              01 · How Peak Bikes Mobile Works
            </p>
            <h2 className="text-3xl sm:text-5xl font-extralight tracking-tight text-[#17191B] leading-[1.08]">
              Workshop Standards Without Loading Your Car.
            </h2>
            <p className="text-base text-[#373B3E] leading-relaxed">
              We bring calibrated torque tools, a portable workstand, and matched consumables directly to your driveway or workplace car park across Chesterfield and North Derbyshire.
            </p>
            <div className="divide-y divide-[#E5E5E2] border-y border-[#E5E5E2]">
              {[
                { num: '01', title: 'Verify Postcode & Book', text: 'Confirm coverage, choose your service, and select a date window.' },
                { num: '02', title: 'On-Site Mechanical Work', text: 'Our mechanic completes agreed labour and safety checks cleanly on-site.' },
                { num: '03', title: 'Digital Service Record', text: 'Torque sign-off and maintenance notes sync to your Peak Bikes Garage.' },
              ].map((step) => (
                <div key={step.num} className="py-4 flex items-baseline gap-5">
                  <span className="text-xs font-mono font-semibold text-[#4A6B4E]">{step.num}</span>
                  <div>
                    <h3 className="text-base font-medium text-[#17191B]">{step.title}</h3>
                    <p className="text-sm text-[#373B3E] mt-0.5">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <MobileWorkshopImage
              asset={MOBILE_WORKSHOP_MEDIA.customerHome}
              priority
              showCaption
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>
      </section>

      {/* 3. Actual Mobile Service Capabilities */}
      <section className="py-16 sm:py-24 border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E5E2]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A6B4E] mb-2">
                02 · Mobile Service Capabilities
              </p>
              <h2 className="text-3xl sm:text-4xl font-extralight tracking-tight text-[#17191B]">
                Confirmed Mobile-Capable Servicing
              </h2>
            </div>
            <Link
              href="/mobile-bike-shop/services"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:text-[#4A6B4E] transition-colors"
            >
              View All Mobile Services
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 divide-y divide-[#E5E5E2] border-b border-[#E5E5E2]">
            {featuredMobileServices.map((svc) => (
              <Link
                key={svc.id}
                href={`/mobile-bike-shop/book?service=${encodeURIComponent(svc.slug)}`}
                className="group py-5 flex items-center justify-between gap-4 border-t border-[#E5E5E2]"
              >
                <div className="space-y-1">
                  <h3 className="text-lg font-light text-[#17191B] group-hover:text-[#4A6B4E] transition-colors">
                    {svc.name}
                  </h3>
                  <p className="text-xs text-[#373B3E] leading-relaxed">{svc.shortDescription}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-[#74787B] group-hover:text-[#4A6B4E] shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. On-Location Work & 5. Workshop-Only Limitations */}
      <section className="bg-white border-b border-[#E5E5E2] py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <MobileWorkshopImage
              asset={MOBILE_WORKSHOP_MEDIA.rearDoorsOpen}
              showCaption
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
            <MobileWorkshopImage
              asset={MOBILE_WORKSHOP_MEDIA.interiorTools}
              showCaption
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pt-4">
            <div className="border-t-2 border-[#4A6B4E] pt-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E]">
                03 · Completed at Your Location
              </p>
              <h3 className="text-2xl font-light text-[#17191B]">
                Driveway &amp; Workplace Ready
              </h3>
              <ul className="space-y-2.5 text-sm text-[#373B3E]">
                {[
                  'Full safety M-checks, torque verification, and pre-ride inspections',
                  'Gear indexing, cable replacement, and derailleur hanger alignment',
                  'Hydraulic brake bleeds, pad swaps, and rotor centring',
                  'Tubeless tyre setups, sealant refreshes, and minor wheel truing',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#4A6B4E] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t-2 border-[#17191B] pt-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#74787B]">
                04 · Workshop-Only Services &amp; Limitations
              </p>
              <h3 className="text-2xl font-light text-[#17191B]">
                Routed to Chesterfield HQ
              </h3>
              <p className="text-sm text-[#373B3E] leading-relaxed">
                Some heavy frame and wheel jobs require stationary bench presses or dedicated workshop tooling and are handled at our{' '}
                <Link href="/services" className="text-[#4A6B4E] font-medium underline underline-offset-4">
                  Chesterfield Workshop
                </Link>
                :
              </p>
              <ul className="space-y-2 text-sm text-[#373B3E]">
                {(workshopOnlyServices.length > 0
                  ? workshopOnlyServices.slice(0, 4).map((s) => s.name)
                  : [
                      'Press-fit bottom bracket extraction & frame facing',
                      'Full custom wheel building & hub bearing rebuilds',
                      'Integrated internal-cockpit headset rebuilds',
                      'Full suspension damper rebuilds',
                    ]
                ).map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Minus className="h-4 w-4 text-[#74787B] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Coverage Area & Postcode Checker */}
      <section id="coverage-check" className="py-16 sm:py-24 border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A6B4E]">
              05 · Coverage Area
            </p>
            <h2 className="text-3xl sm:text-4xl font-extralight tracking-tight text-[#17191B]">
              Check Your Postcode
            </h2>
            <p className="text-sm text-[#373B3E] leading-relaxed">
              Peak Bikes Mobile operates across confirmed postcodes in Chesterfield, North Derbyshire, and the Peak District edge.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {areas.map((a) => (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#E5E5E2] bg-white text-xs font-medium text-[#17191B]"
                >
                  <MapPin className="h-3 w-3 text-[#4A6B4E]" />
                  {a.postcodePrefix} · {a.zoneName}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <PostcodeChecker />
          </div>
        </div>
      </section>

      {/* 7. Mobile Service Plans */}
      <section className="bg-white border-b border-[#E5E5E2] py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E5E2]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A6B4E] mb-2">
                06 · Mobile Service Plans
              </p>
              <h2 className="text-3xl sm:text-4xl font-extralight tracking-tight text-[#17191B]">
                Structured On-Site Servicing
              </h2>
            </div>
            <Link
              href="/mobile-bike-shop/service-plans"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:text-[#4A6B4E] transition-colors"
            >
              Compare Plans &amp; Inclusions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#E5E5E2] border border-[#E5E5E2]">
            {mobilePlans.map((plan) => (
              <div
                key={plan.id}
                className="bg-white p-7 flex flex-col justify-between gap-8"
              >
                <div className="space-y-5">
                  <div className="space-y-1.5 pb-5 border-b border-[#E5E5E2]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-2xl font-light text-[#17191B]">{plan.name}</h3>
                      <span className="text-base font-medium text-[#4A6B4E]">
                        {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                      </span>
                    </div>
                    <p className="text-xs text-[#373B3E] leading-relaxed">{plan.tagline}</p>
                  </div>
                  <ul className="space-y-2">
                    {plan.inclusions.slice(0, 5).map((inc) => (
                      <li key={inc} className="text-xs text-[#373B3E] flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-[#4A6B4E] shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                  {plan.labourNote && (
                    <p className="text-xs text-[#74787B] pt-3 border-t border-[#E5E5E2]">
                      {plan.labourNote}
                    </p>
                  )}
                </div>
                <Link
                  href={`/mobile-bike-shop/book?plan=${encodeURIComponent(plan.slug)}`}
                  className="inline-flex items-center justify-between rounded-[2px] bg-[#17191B] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#4A6B4E] transition-colors"
                >
                  Book {plan.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Booking Process & 9. FAQs */}
      <section className="py-16 sm:py-24 border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A6B4E]">
              07 · Frequently Asked Questions
            </p>
            <h2 className="text-3xl font-extralight tracking-tight text-[#17191B]">
              Preparing for Your Appointment
            </h2>
            <p className="text-sm text-[#373B3E] leading-relaxed">
              Clear answers on driveway requirements, parts quotes, and workshop routing.
            </p>
            <Link
              href="/mobile-bike-shop/faq"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:text-[#4A6B4E]"
            >
              Read All FAQs <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#E5E5E2] border-y border-[#E5E5E2]">
            {MOBILE_FAQS.map((item) => (
              <div key={item.q} className="py-5 space-y-1.5">
                <h3 className="text-base font-medium text-[#17191B]">{item.q}</h3>
                <p className="text-sm text-[#373B3E] leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Final Booking CTA */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-16 sm:pt-20">
        <div className="rounded-[2px] bg-[#17191B] p-10 sm:p-16 text-center space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#739376]">
            Peak Bikes Mobile
          </p>
          <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extralight tracking-tight text-white">
            SPECIALIST SERVICING. AT YOUR DOOR.
          </h2>
          <p className="text-sm sm:text-base text-[#E5E5E2] max-w-xl mx-auto">
            Check your postcode and book your mobile bicycle service in minutes.
          </p>
          <div className="pt-2">
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2.5 rounded-[2px] bg-[#739376] px-8 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A1020] hover:bg-[#87A88A] transition-colors"
            >
              Book Mobile Servicing
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
