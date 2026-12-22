import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import {
  ArrowRight,
  Check,
  MapPin,
  Minus,
  Wrench,
} from 'lucide-react'
import { formatServicePrice, getServicePlans } from '@/lib/services/catalog'
import { MEDIA_REGISTRY } from '@/data/media'

export const metadata: Metadata = {
  title: 'Chesterfield Bicycle Workshop & Servicing | Peak Bikes',
  description:
    'Specialist bicycle servicing, repairs and maintenance from our Chesterfield workshop at Unit 2 Old Brick Works Lane.',
  alternates: { canonical: 'https://peakbikes.co.uk/services' },
}

export const dynamic = 'force-dynamic'

const WORKSHOP_CAPABILITIES = [
  {
    code: '01',
    title: 'Seasonal Servicing & Safety Audits',
    detail:
      'Structured M-check inspections, bolt torque verification across frame and cockpit, and pre-season readiness checks.',
  },
  {
    code: '02',
    title: 'Drivetrain & Gear Indexing',
    detail:
      'Derailleur hanger alignment, mechanical and electronic micro-adjustment, chain wear measurement, and cassette fitting.',
  },
  {
    code: '03',
    title: 'Hydraulic Braking Systems',
    detail:
      'Pad and rotor inspection, caliper centring, and full mineral oil or DOT hydraulic brake bleeds.',
  },
  {
    code: '04',
    title: 'Tyres, Tubeless & Wheel Truing',
    detail:
      'Tubeless rim taping, sealant refreshes, spoke replacement, and lateral/radial wheel truing.',
  },
  {
    code: '05',
    title: 'Frame Bearings & Suspension Care',
    detail:
      'Headset, bottom bracket, and pivot bearing service, plus lower-leg fork and air-sleeve maintenance.',
  },
  {
    code: '06',
    title: 'E-Bike Mechanicals & Boxed Assembly',
    detail:
      'Mechanical servicing for e-MTBs and commuter e-bikes alongside full boxed-bike assembly and PDI.',
  },
]

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Select Service & Book',
    description:
      'Choose a tiered workshop plan or specific repair online, specify your bike model, and reserve a drop-off date.',
  },
  {
    step: '02',
    title: 'Bench Assessment',
    description:
      'Our mechanics inspect wear items and frame interfaces on the stand, logging any recommended parts.',
  },
  {
    step: '03',
    title: 'Upfront Parts Approval',
    description:
      'Labour and parts remain strictly separated. Replacement components are quoted for your approval before fitting.',
  },
  {
    step: '04',
    title: 'Safety Sign-Off & Collection',
    description:
      'Every bike undergoes a torque check and functional test, with service notes saved to your Peak Bikes Garage.',
  },
]

export default async function ServicesLandingPage() {
  const workshopPlans = await getServicePlans('workshop')
  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Peak Bikes Chesterfield Workshop',
    serviceType: 'Bicycle Repair & Maintenance',
    provider: {
      '@type': 'LocalBusiness',
      name: 'Peak Bikes',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Unit 2 Old Brick Works Lane',
        addressLocality: 'Chesterfield',
        postalCode: 'S41 7JD',
        addressCountry: 'GB',
      },
    },
    areaServed: ['Chesterfield', 'North Derbyshire', 'Peak District Edge'],
    url: 'https://peakbikes.co.uk/services',
  }

  return (
    <div className="bg-[#F7F7F5] text-[#17191B] pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />

      {/* 1. Workshop Hero */}
      <section className="relative min-h-[82vh] sm:min-h-[88vh] w-full flex items-end overflow-hidden bg-[#17191B]">
        <img
          src={MEDIA_REGISTRY.workshopHero.src}
          alt={MEDIA_REGISTRY.workshopHero.alt}
          width={MEDIA_REGISTRY.workshopHero.width}
          height={MEDIA_REGISTRY.workshopHero.height}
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

        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-36 pb-16 sm:pb-24 w-full">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#739376] mb-4">
            Chesterfield Specialist Workshop
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extralight tracking-tight text-white max-w-4xl leading-[1.04]">
            PRECISION BEHIND EVERY RIDE.
          </h1>
          <p className="text-base sm:text-xl font-light text-[#E5E5E2] max-w-2xl mt-5 leading-relaxed">
            Specialist bicycle servicing, repairs and maintenance from our Chesterfield workshop.
          </p>

          <div className="mt-9 flex flex-wrap gap-3.5">
            <Link
              href="/services/workshop-booking"
              className="inline-flex items-center gap-2.5 rounded-[2px] bg-[#739376] px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1020] hover:bg-[#87A88A] transition-colors"
            >
              Book a Workshop Service
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/services/plans"
              className="inline-flex items-center gap-2.5 rounded-[2px] border border-white/35 bg-white/10 backdrop-blur-sm px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-white/20 transition-colors"
            >
              Explore Service Plans
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Our Workshop and Approach (Alternating Image + Text) */}
      <section className="bg-white border-b border-[#E5E5E2] py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E]">
              01 · Our Workshop &amp; Approach
            </p>
            <h2 className="text-3xl sm:text-5xl font-extralight tracking-tight text-[#17191B] leading-[1.08]">
              Methodical Bench Work, Built Around Real Trails.
            </h2>
            <p className="text-base text-[#373B3E] leading-relaxed">
              Operating from Unit 2 Old Brick Works Lane in Chesterfield, our workshop is equipped for everything from routine seasonal safety checks to full frame-up rebuilds, press-fit bottom bracket work, and hydraulic bleeding.
            </p>
            <p className="text-sm text-[#74787B] leading-relaxed">
              Prefer servicing at your home or workplace? Our related{' '}
              <Link href="/mobile-bike-shop" className="text-[#4A6B4E] font-medium underline underline-offset-4">
                Peak Bikes Mobile
              </Link>{' '}
              operation brings mobile-capable servicing directly to your driveway across confirmed Derbyshire postcodes.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[2px] border border-[#E5E5E2] bg-[#17191B]">
              <img
                src={MEDIA_REGISTRY.supplierWorkshop.src}
                alt={MEDIA_REGISTRY.supplierWorkshop.alt}
                width={MEDIA_REGISTRY.supplierWorkshop.width}
                height={MEDIA_REGISTRY.supplierWorkshop.height}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Specialist Service Capabilities (Editorial Specification Rows + Image) */}
      <section className="py-16 sm:py-24 border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E]">
                02 · Specialist Capabilities
              </p>
              <h2 className="text-3xl sm:text-4xl font-extralight tracking-tight text-[#17191B]">
                What Our Bench Mechanics Maintain
              </h2>
              <p className="text-sm text-[#373B3E] leading-relaxed">
                Every mechanical operation is carried out to manufacturer torque tolerances with clean component preparation.
              </p>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] border border-[#E5E5E2] bg-[#17191B]">
              <img
                src={MEDIA_REGISTRY.componentsDetail.src}
                alt={MEDIA_REGISTRY.componentsDetail.alt}
                width={MEDIA_REGISTRY.componentsDetail.width}
                height={MEDIA_REGISTRY.componentsDetail.height}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <Link
              href="/services/repairs"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:text-[#4A6B4E] transition-colors"
            >
              Browse Full Repairs Directory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#E5E5E2] border-y border-[#E5E5E2] bg-white px-6 sm:px-8">
            {WORKSHOP_CAPABILITIES.map((item) => (
              <div key={item.code} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                <span className="sm:col-span-1 text-xs font-mono text-[#74787B]">{item.code}</span>
                <h3 className="sm:col-span-5 text-lg font-light text-[#17191B]">{item.title}</h3>
                <p className="sm:col-span-6 text-sm text-[#373B3E] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Service Plan Comparison */}
      <section className="bg-white border-b border-[#E5E5E2] py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E5E2]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E] mb-2">
                03 · Service Plan Comparison
              </p>
              <h2 className="text-3xl sm:text-5xl font-extralight tracking-tight text-[#17191B]">
                Essential, Performance, Complete &amp; Overhaul
              </h2>
            </div>
            <Link
              href="/services/plans"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:text-[#4A6B4E] transition-colors"
            >
              Full Plan Matrix
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-px bg-[#E5E5E2] border border-[#E5E5E2]">
            {workshopPlans.map((plan) => (
              <div
                key={plan.id}
                className="bg-white p-7 flex flex-col justify-between gap-8"
              >
                <div className="space-y-5">
                  <div className="space-y-1.5 pb-5 border-b border-[#E5E5E2]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#4A6B4E]">
                      {plan.tierCode.replace(/_/g, ' ')}
                    </p>
                    <h3 className="text-2xl font-light text-[#17191B]">{plan.name}</h3>
                    <p className="text-lg font-medium text-[#17191B] pt-1">
                      {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                    </p>
                    <p className="text-xs text-[#373B3E] leading-relaxed pt-1">{plan.tagline}</p>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#74787B]">
                      Inclusions
                    </p>
                    <ul className="space-y-2">
                      {plan.inclusions.map((inc) => (
                        <li key={inc} className="text-xs text-[#373B3E] flex items-start gap-2">
                          <Check className="h-3.5 w-3.5 text-[#4A6B4E] shrink-0 mt-0.5" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {plan.exclusions.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-[#E5E5E2]">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#74787B]">
                        Exclusions
                      </p>
                      <ul className="space-y-1.5">
                        {plan.exclusions.map((exc) => (
                          <li key={exc} className="text-xs text-[#74787B] flex items-start gap-2">
                            <Minus className="h-3.5 w-3.5 text-[#74787B] shrink-0 mt-0.5" />
                            <span>{exc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="space-y-1.5 pt-3 border-t border-[#E5E5E2] text-xs text-[#373B3E]">
                    <p>
                      <span className="font-semibold text-[#17191B]">Parts:</span> Replacement parts quoted separately for approval.
                    </p>
                    {plan.labourNote && (
                      <p>
                        <span className="font-semibold text-[#17191B]">Additional labour:</span> {plan.labourNote}
                      </p>
                    )}
                  </div>
                </div>

                <Link
                  href={`/services/workshop-booking?plan=${encodeURIComponent(plan.slug)}`}
                  className="inline-flex items-center justify-between rounded-[2px] bg-[#17191B] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#4A6B4E] transition-colors"
                >
                  Book {plan.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How the Service Process Works */}
      <section className="py-16 sm:py-24 border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E] mb-2">
              04 · Service Process
            </p>
            <h2 className="text-3xl sm:text-4xl font-extralight tracking-tight text-[#17191B]">
              From Drop-Off to Trail Ready
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {PROCESS_STEPS.map((s) => (
              <div key={s.step} className="border-t-2 border-[#17191B] pt-5 space-y-2.5">
                <span className="text-xs font-mono text-[#4A6B4E] font-semibold">{s.step}</span>
                <h3 className="text-lg font-medium text-[#17191B]">{s.title}</h3>
                <p className="text-sm text-[#373B3E] leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Parts Approval & Transparency (Alternating Text + Image) */}
      <section className="bg-white border-b border-[#E5E5E2] py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[2px] border border-[#E5E5E2] bg-[#17191B]">
              <img
                src={MEDIA_REGISTRY.staffOperations.src}
                alt={MEDIA_REGISTRY.staffOperations.alt}
                width={MEDIA_REGISTRY.staffOperations.width}
                height={MEDIA_REGISTRY.staffOperations.height}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E]">
              05 · Parts Approval &amp; Transparency
            </p>
            <h2 className="text-3xl sm:text-4xl font-extralight tracking-tight text-[#17191B]">
              Zero Unapproved Parts or Surprise Invoices.
            </h2>
            <p className="text-base text-[#373B3E] leading-relaxed">
              Service plan pricing covers mechanical labour and safety checks only. Whenever your bike needs new brake pads, bearings, cables, chains, or sealant, we quote the exact part cost and confirm with you before fitting.
            </p>
            <p className="text-sm text-[#74787B] leading-relaxed">
              Completed workshop records and replaced component notes are logged directly against your bicycle in your Peak Bikes Garage.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Workshop Location & 8. Booking CTA */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-16 sm:pt-20">
        <div className="bg-[#17191B] text-white rounded-[2px] p-8 sm:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#739376]">
              06 · Workshop Location &amp; Booking
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-extralight tracking-tight leading-tight">
              Chesterfield Workshop
            </h2>
            <div className="flex items-start gap-2.5 text-sm text-[#E5E5E2] pt-1">
              <MapPin className="h-4 w-4 text-[#739376] shrink-0 mt-1" />
              <span>Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD, United Kingdom</span>
            </div>
            <p className="text-sm text-[#A9B2C3] max-w-xl leading-relaxed">
              Book your workshop drop-off online or compare our tiered plans before selecting a date.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3.5">
            <Link
              href="/services/workshop-booking"
              className="inline-flex items-center gap-2 rounded-[2px] bg-[#739376] px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1020] hover:bg-[#87A88A] transition-colors"
            >
              <Wrench className="h-4 w-4" />
              Book a Workshop Service
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/services/plans"
              className="inline-flex items-center gap-2 rounded-[2px] border border-white/30 px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:border-[#739376] transition-colors"
            >
              Compare Plans
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
