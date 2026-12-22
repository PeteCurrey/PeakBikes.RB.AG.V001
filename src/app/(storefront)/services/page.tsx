import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sparkles,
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
    <div className="pt-[112px] pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
      {/* Editorial Hero */}
      <section className="relative border-b border-white/10 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-cover bg-center opacity-25"
          style={{ backgroundImage: "url('/images/login/supplier-workshop.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-b from-[#060A14]/70 via-[#0A1020]/85 to-[#0A1020]"
        />

        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-28">
          <p className="text-[11px] font-light uppercase tracking-[0.22em] text-av-accent mb-4">
            Peak Bikes Service Ecosystem
          </p>
          <h1 className="pb-title text-4xl sm:text-6xl lg:text-7xl text-av-ivory max-w-4xl">
            Precision Servicing. Workshop or Doorstep.
          </h1>
          <p className="text-base sm:text-lg text-av-mist font-light max-w-2xl mt-6 leading-relaxed">
            From routine safety inspections and seasonal drivetrain resets to hydraulic brake bleeds and full-frame overhauls — delivered at our Chesterfield workshop or brought directly to your home or workplace.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/services/workshop-booking"
              className="inline-flex items-center gap-2.5 rounded-[2px] bg-av-accent px-6 py-4 text-xs font-normal uppercase tracking-[0.16em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
            >
              Book a Workshop Service
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2.5 rounded-[2px] border border-av-accent/70 bg-av-accent/10 px-6 py-4 text-xs font-light uppercase tracking-[0.16em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors"
            >
              Book a Mobile Service
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Two Clear Destinations: Workshop vs Mobile */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-20">
        <div className="mb-12">
          <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent mb-3">
            Choose Your Service Operation
          </p>
          <h2 className="pb-section-title text-av-ivory">
            Chesterfield Workshop vs Peak Bikes Mobile
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-[2px] border border-white/10 bg-[#111A2E]/80 p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-av-accent">
                <Wrench className="h-4 w-4" />
                In-Store Service Centre
              </div>
              <h3 className="text-2xl sm:text-3xl font-light text-av-ivory">
                Peak Bikes Workshop
              </h3>
              <p className="text-sm text-av-mist leading-relaxed">
                Drop your bike into Unit 2 Old Brick Works Lane, Chesterfield (S41 7JD) for full bench diagnostics, press-fit bottom bracket work, wheel repairs, seasonal resets, and suspension checks.
              </p>
              <ul className="space-y-2 text-sm text-av-mist pt-2">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-av-accent shrink-0" />
                  Full workshop tooling for complex frame &amp; bearing work
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-av-accent shrink-0" />
                  All 4 service tiers including Premium Overhaul
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-av-accent shrink-0" />
                  Direct service history sync to your Peak Bikes Garage
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/services/workshop-booking"
                className="inline-flex items-center gap-2 rounded-[2px] bg-av-accent px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
              >
                Book Workshop
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/services/plans"
                className="inline-flex items-center gap-2 rounded-[2px] border border-white/20 px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-ivory hover:border-av-accent transition-colors"
              >
                View Workshop Plans
              </Link>
            </div>
          </div>

          <div className="rounded-[2px] border border-av-accent/35 bg-[#111A2E] p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-av-accent">
                <MapPin className="h-4 w-4" />
                Mobile Bike Shop
              </div>
              <h3 className="text-2xl sm:text-3xl font-light text-av-ivory">
                Peak Bikes Mobile
              </h3>
              <p className="text-sm text-av-mist leading-relaxed">
                We bring professional bicycle servicing, repairs, and safety checks directly to your home, workplace, or confirmed local meeting point across Chesterfield and North Derbyshire.
              </p>
              <ul className="space-y-2 text-sm text-av-mist pt-2">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-av-accent shrink-0" />
                  Zero bike transport or shop drop-off queues
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-av-accent shrink-0" />
                  Postcode-verified coverage across S40–S45, DE4 &amp; DE45
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-av-accent shrink-0" />
                  Transparent separation of mobile-capable vs workshop-only jobs
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/mobile-bike-shop/book"
                className="inline-flex items-center gap-2 rounded-[2px] bg-av-accent px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
              >
                Book Mobile Service
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/mobile-bike-shop"
                className="inline-flex items-center gap-2 rounded-[2px] border border-white/20 px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-ivory hover:border-av-accent transition-colors"
              >
                Explore Mobile Bike Shop
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="border-y border-white/10 bg-[#060A14]/60 py-20">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent mb-3">
                What We Maintain
              </p>
              <h2 className="pb-section-title text-av-ivory">
                Workshop &amp; Mechanical Capabilities
              </h2>
            </div>
            <Link
              href="/services/repairs"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-accent hover:text-av-ivory transition-colors"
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
                className="rounded-[2px] border border-white/10 bg-[#111A2E]/60 p-6 space-y-3"
              >
                <h3 className="text-lg font-light text-av-ivory">{item.title}</h3>
                <p className="text-sm text-av-mist leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Plans Preview */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent mb-3">
              Structured Maintenance
            </p>
            <h2 className="pb-section-title text-av-ivory">Tiered Service Plans</h2>
          </div>
          <Link
            href="/services/plans"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-av-accent hover:text-av-ivory transition-colors"
          >
            Compare All Plans &amp; Inclusions
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {workshopPlans.map((plan) => (
            <div
              key={plan.id}
              className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <p className="text-[10px] uppercase tracking-[0.18em] text-av-accent">
                  Workshop Plan
                </p>
                <h3 className="text-xl font-light text-av-ivory">{plan.name}</h3>
                <p className="text-xs text-av-mist leading-relaxed">{plan.tagline}</p>
                <ul className="space-y-1.5 pt-2 border-t border-white/10">
                  {plan.inclusions.slice(0, 4).map((inc) => (
                    <li key={inc} className="text-xs text-av-mist flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-av-accent shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={`/services/workshop-booking?plan=${encodeURIComponent(plan.slug)}`}
                className="inline-flex items-center justify-between rounded-[2px] border border-white/15 px-4 py-2.5 text-xs uppercase tracking-[0.12em] text-av-ivory hover:border-av-accent hover:text-av-accent transition-colors"
              >
                Book {plan.name}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Trust & Aftercare */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
        <div className="rounded-[2px] border border-white/10 bg-[#111A2E]/80 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <ShieldCheck className="h-6 w-6 text-av-accent shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-light text-av-ivory">Transparent Parts Approval</h3>
              <p className="text-xs text-av-mist mt-1.5 leading-relaxed">
                Labour and parts are always separated. If your bike needs new pads, bearings, or cables, we quote and confirm with you before fitting.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <Calendar className="h-6 w-6 text-av-accent shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-light text-av-ivory">Permanent Bike Service Dossier</h3>
              <p className="text-xs text-av-mist mt-1.5 leading-relaxed">
                Completed workshop and mobile services are recorded directly against your bicycle in your Peak Bikes Garage.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <Sparkles className="h-6 w-6 text-av-accent shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-light text-av-ivory">Integrated Rider Support</h3>
              <p className="text-xs text-av-mist mt-1.5 leading-relaxed">
                Need compatibility advice before booking? Speak with our AI Pit Crew or message our workshop mechanics directly.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
