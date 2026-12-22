import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { getServicePlans } from '@/lib/services/catalog'

export const metadata: Metadata = {
  title: 'Bicycle Servicing, Workshop & Mobile Repairs | Peak Bikes',
  description:
    'Professional bicycle servicing, repairs, safety inspections, and tiered maintenance plans at the Peak Bikes Chesterfield Workshop or via Peak Bikes Mobile.',
  alternates: { canonical: 'https://peakbikes.co.uk/services' },
}

export const dynamic = 'force-dynamic'

export default async function ServicesLandingPage() {
  const workshopPlans = await getServicePlans('workshop')
  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Peak Bikes Chesterfield Workshop & Mobile Servicing',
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

      {/* Full-Screen Editorial Hero */}
      <section className="relative min-h-[85vh] sm:min-h-screen w-full flex items-center overflow-hidden bg-[#17191B]">
        <img
          src="/images/services/peak-bikes-workshop-hero.jpg"
          alt="Peak Bikes Chesterfield specialist mountain bike workshop with full-suspension MTB in repair stand and precision tool wall"
          className="absolute inset-0 w-full h-full object-cover object-center"
          fetchPriority="high"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17191B]/90 via-[#17191B]/55 to-[#17191B]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#17191B]/80 via-transparent to-[#17191B]/45"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-32 pb-20 w-full">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2DD4BF] mb-4">
            Peak Bikes Workshop &amp; Mobile Servicing
          </p>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extralight tracking-tight text-white max-w-3xl leading-[1.04]">
            Precision Servicing. Workshop or Doorstep.
          </h1>
          <p className="text-base sm:text-lg text-[#E5E5E2] max-w-2xl mt-5 leading-relaxed">
            From routine safety inspections and seasonal drivetrain resets to hydraulic brake bleeds and full-frame overhauls — delivered at our Chesterfield workshop or brought directly to your home or workplace.
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <Link
              href="/services/workshop-booking"
              className="inline-flex items-center gap-2.5 rounded-[4px] bg-[#2DD4BF] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1020] hover:bg-[#5EEAD4] transition-colors"
            >
              Book a Workshop Service
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2.5 rounded-[4px] border border-white/35 bg-white/10 backdrop-blur-sm px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-white/20 transition-colors"
            >
              Book a Mobile Service
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Two Clear Destinations: Workshop vs Mobile */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-20">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#14B8A6] mb-2">
            Choose Your Service Operation
          </p>
          <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
            Chesterfield Workshop vs Peak Bikes Mobile
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Workshop Card */}
          <div className="rounded-[4px] border border-[#E5E5E2] bg-white overflow-hidden flex flex-col justify-between">
            <div>
              <div className="relative aspect-[16/9] overflow-hidden bg-[#17191B]">
                <img
                  src="/images/login/supplier-workshop.jpg"
                  alt="Peak Bikes Chesterfield Workshop"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 sm:p-8 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#14B8A6]">
                  <Wrench className="h-4 w-4" />
                  In-Store Service Centre
                </div>
                <h3 className="text-2xl font-light text-[#17191B]">
                  Peak Bikes Workshop
                </h3>
                <p className="text-sm text-[#373B3E] leading-relaxed">
                  Drop your bike into Unit 2 Old Brick Works Lane, Chesterfield (S41 7JD) for full bench diagnostics, press-fit bottom bracket work, wheel repairs, seasonal resets, and suspension checks.
                </p>
                <ul className="space-y-2 text-sm text-[#373B3E] pt-2">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#14B8A6] shrink-0" />
                    Full workshop tooling for complex frame &amp; bearing work
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#14B8A6] shrink-0" />
                    All 4 service tiers including Premium Overhaul
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#14B8A6] shrink-0" />
                    Direct service history sync to your Peak Bikes Garage
                  </li>
                </ul>
              </div>
            </div>
            <div className="px-7 sm:px-8 pb-7 sm:pb-8 flex flex-wrap gap-3">
              <Link
                href="/services/workshop-booking"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#2DD4BF] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#0A1020] hover:bg-[#5EEAD4] transition-colors"
              >
                Book Workshop
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/services/plans"
                className="inline-flex items-center gap-2 rounded-[4px] border border-[#E5E5E2] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#17191B] hover:border-[#17191B] transition-colors"
              >
                View Workshop Plans
              </Link>
            </div>
          </div>

          {/* Mobile Card */}
          <div className="rounded-[4px] border border-[#E5E5E2] bg-white overflow-hidden flex flex-col justify-between">
            <div>
              <div className="relative aspect-[16/9] overflow-hidden bg-[#17191B]">
                <img
                  src="/images/mobile-workshop/webp/01-van-side-profile.webp"
                  alt="Peak Bikes Mobile Workshop Van"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 sm:p-8 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#14B8A6]">
                  <MapPin className="h-4 w-4" />
                  Mobile Bike Shop
                </div>
                <h3 className="text-2xl font-light text-[#17191B]">
                  Peak Bikes Mobile
                </h3>
                <p className="text-sm text-[#373B3E] leading-relaxed">
                  We bring professional bicycle servicing, repairs, and safety checks directly to your home, workplace, or confirmed local meeting point across Chesterfield and North Derbyshire.
                </p>
                <ul className="space-y-2 text-sm text-[#373B3E] pt-2">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#14B8A6] shrink-0" />
                    Zero bike transport or shop drop-off queues
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#14B8A6] shrink-0" />
                    Postcode-verified coverage across S40–S45, DE4 &amp; DE45
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#14B8A6] shrink-0" />
                    Transparent separation of mobile-capable vs workshop-only jobs
                  </li>
                </ul>
              </div>
            </div>
            <div className="px-7 sm:px-8 pb-7 sm:pb-8 flex flex-wrap gap-3">
              <Link
                href="/mobile-bike-shop/book"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#17191B] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#373B3E] transition-colors"
              >
                Book Mobile Service
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/mobile-bike-shop"
                className="inline-flex items-center gap-2 rounded-[4px] border border-[#E5E5E2] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#17191B] hover:border-[#17191B] transition-colors"
              >
                Explore Mobile Bike Shop
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Engaging Workshop Visual Strip */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-[#E5E5E2]">
            <img
              src="/images/editorial/components-detail.jpg"
              alt="Precision mountain bike suspension fork, hydraulic brake rotor, and crankset"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-[#E5E5E2]">
            <img
              src="/images/mobile-workshop/webp/04-interior-tools-storage.webp"
              alt="Organised workshop tooling and diagnostic equipment"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-[#E5E5E2]">
            <img
              src="/images/mobile-workshop/webp/03-rear-doors-open-workshop.webp"
              alt="Mobile bike workshop van open and ready for roadside and driveway repairs"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="border-y border-[#E5E5E2] bg-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#14B8A6] mb-2">
                What We Maintain
              </p>
              <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
                Workshop &amp; Mechanical Capabilities
              </h2>
            </div>
            <Link
              href="/services/repairs"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#14B8A6] hover:text-[#0D9488] transition-colors"
            >
              Browse Full Repairs Directory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: 'Seasonal Servicing & Safety Inspections',
                body: 'Full M-check safety audits, torque verification, and pre-season readiness checks before big trail days or winter commuting.',
              },
              {
                title: 'Drivetrain & Gear Indexing',
                body: 'Derailleur hanger alignment, cable/electronic micro-adjustment, chain wear measurement, and cassette or chainring replacement.',
              },
              {
                title: 'Brakes & Hydraulic Bleeding',
                body: 'Pad and rotor inspection, caliper alignment, and hydraulic fluid bleeds for supported mineral oil and DOT systems.',
              },
              {
                title: 'Tyres, Tubeless & Wheel Truing',
                body: 'Puncture repairs, tubeless rim taping and sealant refreshes, spoke replacements, and precision wheel truing.',
              },
              {
                title: 'Suspension & Bearing Care',
                body: 'Headset and bottom bracket servicing, plus suspension setup and lower-leg servicing subject to confirmed workshop capability.',
              },
              {
                title: 'E-Bike Mechanicals & New Bike Assembly',
                body: 'Mechanical servicing for heavier e-MTBs and commuter e-bikes, plus full boxed-bike assembly and PDI safety sign-off.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-[4px] border border-[#E5E5E2] bg-[#F7F7F5] p-6 space-y-2.5"
              >
                <h3 className="text-lg font-light text-[#17191B]">{item.title}</h3>
                <p className="text-sm text-[#373B3E] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Plans Preview */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#14B8A6] mb-2">
              Structured Maintenance
            </p>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
              Tiered Service Plans
            </h2>
          </div>
          <Link
            href="/services/plans"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#14B8A6] hover:text-[#0D9488] transition-colors"
          >
            Compare All Plans &amp; Inclusions
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {workshopPlans.map((plan) => (
            <div
              key={plan.id}
              className="rounded-[4px] border border-[#E5E5E2] bg-white p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#14B8A6]">
                  Workshop Plan
                </p>
                <h3 className="text-xl font-light text-[#17191B]">{plan.name}</h3>
                <p className="text-xs text-[#373B3E] leading-relaxed">{plan.tagline}</p>
                <ul className="space-y-1.5 pt-2 border-t border-[#E5E5E2]">
                  {plan.inclusions.slice(0, 4).map((inc) => (
                    <li key={inc} className="text-xs text-[#373B3E] flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#14B8A6] shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={`/services/workshop-booking?plan=${encodeURIComponent(plan.slug)}`}
                className="inline-flex items-center justify-between rounded-[4px] border border-[#E5E5E2] bg-[#F7F7F5] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#17191B] hover:border-[#14B8A6] hover:text-[#14B8A6] transition-colors"
              >
                Book {plan.name}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Trust & Aftercare */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="rounded-[4px] border border-[#E5E5E2] bg-white p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <ShieldCheck className="h-6 w-6 text-[#14B8A6] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-light text-[#17191B]">Transparent Parts Approval</h3>
              <p className="text-xs text-[#373B3E] mt-1.5 leading-relaxed">
                Labour and parts are always separated. If your bike needs new pads, bearings, or cables, we quote and confirm with you before fitting.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <Calendar className="h-6 w-6 text-[#14B8A6] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-light text-[#17191B]">Permanent Bike Service Dossier</h3>
              <p className="text-xs text-[#373B3E] mt-1.5 leading-relaxed">
                Completed workshop and mobile services are recorded directly against your bicycle in your Peak Bikes Garage.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <Wrench className="h-6 w-6 text-[#14B8A6] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-light text-[#17191B]">Specialist Pit Crew Support</h3>
              <p className="text-xs text-[#373B3E] mt-1.5 leading-relaxed">
                Need compatibility advice before booking? Speak with the Peak Bikes Pit Crew or message our workshop mechanics directly.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
