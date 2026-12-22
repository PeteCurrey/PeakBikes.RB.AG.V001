import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wrench,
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
  title: 'Peak Bikes Mobile | The Workshop Comes To You',
  description:
    'Professional mobile bicycle servicing, repairs, and maintenance delivered at your home or workplace across Chesterfield and North Derbyshire.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop' },
}

export const dynamic = 'force-dynamic'

export default async function MobileBikeShopHomePage() {
  const [mobilePlans, mobileServices, areas] = await Promise.all([
    getServicePlans('mobile'),
    getServiceCatalog({ operationMode: 'mobile_capable' }),
    getMobileServiceAreas(),
  ])

  const featuredServices = mobileServices.slice(0, 8)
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

      {/* SECTION 01 – FULL-SCREEN HD HERO */}
      <section className="relative min-h-[85vh] sm:min-h-screen w-full flex items-center overflow-hidden bg-[#17191B]">
        <img
          src={MOBILE_WORKSHOP_MEDIA.lifestyleHero.src}
          alt={MOBILE_WORKSHOP_MEDIA.lifestyleHero.alt}
          className="absolute inset-0 w-full h-full object-cover object-center"
          fetchPriority="high"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#17191B]/92 via-[#17191B]/55 to-[#17191B]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#17191B]/85 via-transparent to-[#17191B]/45"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-24 sm:py-32 w-full">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E65B27] mb-4">
            Peak Bikes Mobile Workshop
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extralight tracking-tight text-white max-w-4xl leading-[1.04]">
            THE WORKSHOP COMES TO YOU.
          </h1>
          <p className="text-base sm:text-xl text-[#E5E5E2] font-light max-w-2xl mt-6 leading-relaxed">
            Professional bicycle servicing, repairs and maintenance delivered wherever you ride across Chesterfield and North Derbyshire.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2.5 rounded-[4px] bg-[#E65B27] px-7 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#C94A1B] transition-colors"
            >
              Book Your Mobile Service
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/mobile-bike-shop/services"
              className="inline-flex items-center gap-2.5 rounded-[4px] border border-white/35 bg-white/10 backdrop-blur-sm px-7 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-white/20 transition-colors"
            >
              Explore Mobile Services
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-8 text-[11px] uppercase tracking-[0.16em] text-[#E5E5E2]/70">
            {MOBILE_WORKSHOP_MEDIA.lifestyleHero.caption}
          </p>
        </div>
      </section>

      {/* SECTION 02 – THE EXPERIENCE */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 border-b border-[#E5E5E2] space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27]">
              02 · The Experience
            </p>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
              Workshop Standards, Zero Transport Hassle.
            </h2>
            <p className="text-sm sm:text-base text-[#373B3E] leading-relaxed">
              Peak Bikes Mobile brings trained mechanical servicing directly to your home, workplace, or another suitable location within our confirmed Derbyshire service area. No loading muddy bikes into your boot, no multi-day shop drop-off queues, and no guesswork on pricing.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {[
                {
                  title: 'Convenience',
                  body: 'Servicing completed on your driveway or office car park while you work or ride.',
                },
                {
                  title: 'Quality',
                  body: 'Calibrated torque checks, manufacturer-aligned procedures, and clean execution.',
                },
                {
                  title: 'Transparency',
                  body: 'Clear separation of labour and parts, with every replacement approved upfront.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-[4px] border border-[#E5E5E2] bg-white p-5 space-y-1.5"
                >
                  <h3 className="text-sm font-semibold text-[#17191B]">{item.title}</h3>
                  <p className="text-xs text-[#373B3E] leading-relaxed">{item.body}</p>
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

      {/* SECTION 03 – HOW IT WORKS */}
      <section className="bg-white border-b border-[#E5E5E2] py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27] mb-2">
                03 · How It Works
              </p>
              <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
                Three Simple Stages
              </h2>
            </div>
            <Link
              href="/mobile-bike-shop/how-it-works"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:text-[#E65B27] transition-colors"
            >
              Read Full Guide
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01 – BOOK',
                title: 'Choose your bicycle, service and preferred appointment.',
                body: 'Select a bike from your Peak Bikes Garage or enter its details, verify your postcode, and pick an available window or request a date.',
              },
              {
                num: '02 – WE ARRIVE',
                title: 'The mobile workshop comes to your chosen location.',
                body: 'Our mechanic arrives at your home or workplace with specialist tools and agreed parts, completing the work cleanly on-site.',
              },
              {
                num: '03 – RIDE',
                title: 'Your bicycle is serviced, checked and ready for its next adventure.',
                body: 'Receive a full safety sign-off and digital service record saved directly to your Peak Bikes customer account.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-[4px] border border-[#E5E5E2] bg-[#F7F7F5] p-8 space-y-4"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27]">{step.num}</p>
                <h3 className="text-xl font-medium text-[#17191B] leading-snug">{step.title}</h3>
                <p className="text-sm text-[#373B3E] leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04 – MOBILE SERVICES */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 border-b border-[#E5E5E2] space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27] mb-2">
              04 · Mobile Services
            </p>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
              Confirmed Mobile-Capable Servicing
            </h2>
          </div>
          <Link
            href="/mobile-bike-shop/services"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:text-[#E65B27] transition-colors"
          >
            View All Mobile Services
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredServices.map((svc) => (
            <Link
              key={svc.id}
              href={`/mobile-bike-shop/book?service=${encodeURIComponent(svc.slug)}`}
              className="group rounded-[4px] border border-[#E5E5E2] bg-white p-6 flex flex-col justify-between gap-4 hover:border-[#E65B27] transition-colors"
            >
              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
                  Mobile Capable
                </p>
                <h3 className="text-base font-semibold text-[#17191B] group-hover:text-[#E65B27] transition-colors">
                  {svc.name}
                </h3>
                <p className="text-xs text-[#373B3E] leading-relaxed">{svc.shortDescription}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#17191B] group-hover:text-[#E65B27]">
                Book Service <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 05 – SERVICE PACKAGES */}
      <section className="bg-white border-b border-[#E5E5E2] py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27] mb-2">
                05 · Service Packages
              </p>
              <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
                Mobile Service Plans
              </h2>
            </div>
            <Link
              href="/mobile-bike-shop/service-plans"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:text-[#E65B27] transition-colors"
            >
              Compare Plans &amp; Inclusions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {mobilePlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-[4px] border border-[#E5E5E2] bg-[#F7F7F5] p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xl font-semibold text-[#17191B]">{plan.name}</h3>
                    <span className="text-xs font-semibold text-[#E65B27]">
                      {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                    </span>
                  </div>
                  <p className="text-xs text-[#373B3E]">{plan.tagline}</p>
                  <ul className="space-y-2 border-t border-[#E5E5E2] pt-4">
                    {plan.inclusions.slice(0, 5).map((inc) => (
                      <li key={inc} className="text-xs text-[#373B3E] flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#E65B27] shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={`/mobile-bike-shop/book?plan=${encodeURIComponent(plan.slug)}`}
                  className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#17191B] px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#E65B27] transition-colors"
                >
                  Book {plan.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 06 – THE MOBILE WORKSHOP */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 border-b border-[#E5E5E2] space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27] mb-2">
              06 · The Mobile Workshop
            </p>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
              Built for Clean, Methodical On-Site Work
            </h2>
          </div>
          <p className="text-xs text-[#74787B] max-w-md">
            Conceptual visualisations of the Peak Bikes Mobile workshop fit-out and livery. Equipment and availability are confirmed per booking.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <MobileWorkshopImage
            asset={MOBILE_WORKSHOP_MEDIA.sideProfile}
            showCaption
            sizes="(max-width: 768px) 100vw, 33vw"
          />
          <MobileWorkshopImage
            asset={MOBILE_WORKSHOP_MEDIA.technicianMtb}
            showCaption
            sizes="(max-width: 768px) 100vw, 33vw"
          />
          <MobileWorkshopImage
            asset={MOBILE_WORKSHOP_MEDIA.workplaceService}
            showCaption
            sizes="(max-width: 768px) 100vw, 33vw"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Wrench,
              title: 'Specialist Tools',
              body: 'Calibrated torque wrenches, wheel truing equipment, hydraulic bleed kits, and drivetrain gauges brought to your location.',
            },
            {
              icon: Sparkles,
              title: 'Professional Working Environment',
              body: 'Clean, organised setup with protective floor mats and dedicated workstand positioning so driveways and car parks stay spotless.',
            },
            {
              icon: ClipboardCheck,
              title: 'Parts & Consumables',
              body: 'Common wear items—chains, pads, cables, tubes, and sealants—are matched to your booking notes before arrival.',
            },
            {
              icon: ShieldCheck,
              title: 'Quality Control',
              body: 'Every service concludes with a structured safety checklist, torque verification, and functional test.',
            },
            {
              icon: Clock,
              title: 'Respect for Your Time',
              body: 'Clear appointment windows and transparent communication if workshop-only bench work is ever needed.',
            },
            {
              icon: MapPin,
              title: 'Backed by Chesterfield HQ',
              body: 'Connected directly to our physical workshop at Unit 2 Old Brick Works Lane for heavy repairs or parts sourcing.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-[4px] border border-[#E5E5E2] bg-white p-6 space-y-3"
            >
              <Icon className="h-5 w-5 text-[#E65B27]" />
              <h3 className="text-base font-semibold text-[#17191B]">{title}</h3>
              <p className="text-xs text-[#373B3E] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 07 – WHERE WE OPERATE */}
      <section className="bg-white border-b border-[#E5E5E2] py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27]">
              07 · Where We Operate
            </p>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
              Check Your Postcode
            </h2>
            <p className="text-sm text-[#373B3E] leading-relaxed">
              Peak Bikes Mobile operates across confirmed postcodes in Chesterfield, North Derbyshire, and the Peak District edge. Enter your postcode to verify coverage before booking.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {areas.map((a) => (
                <span
                  key={a.id}
                  className="px-2.5 py-1 rounded-[4px] border border-[#E5E5E2] bg-[#F7F7F5] text-xs font-medium text-[#17191B]"
                >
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

      {/* SECTION 08 – WHY PEAK BIKES MOBILE */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 border-b border-[#E5E5E2]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27] mb-2">
              08 · Why Peak Bikes Mobile
            </p>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
              Personal Service Without Compromise
            </h2>
          </div>
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                title: 'Professional Workmanship',
                body: 'Consistent mechanical standards aligned with our Chesterfield workshop.',
              },
              {
                title: 'Transparent Pricing',
                body: 'Labour, parts, and any applicable travel surcharges are confirmed before work begins.',
              },
              {
                title: 'Personal One-to-One Service',
                body: 'Speak directly with the mechanic working on your bike about setup, feel, and wear.',
              },
              {
                title: 'Reduced Disruption',
                body: 'Keep your bike until the moment of your appointment and ride as soon as it is finished.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-[4px] border border-[#E5E5E2] bg-white p-6 space-y-2"
              >
                <h3 className="text-base font-semibold text-[#17191B]">{item.title}</h3>
                <p className="text-xs text-[#373B3E] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 09 – VERIFIED RIDER FEEDBACK */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16">
        <div className="rounded-[4px] border border-[#E5E5E2] bg-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E65B27]">
              09 · Verified Rider Feedback
            </p>
            <h2 className="text-2xl font-light text-[#17191B]">
              Real Rider Reviews &amp; Service Records
            </h2>
            <p className="text-sm text-[#373B3E] leading-relaxed">
              We only publish verified customer reviews once completed service feedback is submitted. Every completed appointment is logged in your Peak Bikes Garage with full service notes.
            </p>
          </div>
          <Link
            href="/account/services"
            className="inline-flex items-center gap-2 rounded-[4px] border border-[#17191B] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#17191B] hover:border-[#E65B27] hover:text-[#E65B27] transition-colors shrink-0"
          >
            View My Service History
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* SECTION 10 – FINAL BOOKING CTA (Dark Editorial Accent Block) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-4">
        <div className="rounded-[4px] bg-[#17191B] p-10 sm:p-16 text-center space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E65B27]">
            Peak Bikes Mobile
          </p>
          <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extralight tracking-tight text-white">
            YOUR BIKE. OUR WORKSHOP. YOUR LOCATION.
          </h2>
          <p className="text-sm sm:text-base text-[#E5E5E2] max-w-xl mx-auto">
            Check your postcode and book your next mobile bicycle service in minutes.
          </p>
          <div className="pt-2">
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2.5 rounded-[4px] bg-[#E65B27] px-8 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#C94A1B] transition-colors"
            >
              Book Your Mobile Service
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
