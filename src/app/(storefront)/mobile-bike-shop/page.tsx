import type { Metadata } from 'next'
import React from 'react'
import { isMobileServiceLive } from '@/config/facts'
import { MobileServiceClosed } from '@/components/services/MobileServiceClosed'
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
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'Mobile Bike Servicing Around Chesterfield | Peak Bikes',
  description:
    'Bike servicing at your home or workplace around Chesterfield. See the areas and whether bookings are open.',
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
    a: 'Some jobs need the tools in our Chesterfield workshop. If yours does, we will tell you before any work starts.',
  },
]

export default async function MobileBikeShopHomePage() {
  if (!isMobileServiceLive()) return <MobileServiceClosed />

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
    <div className="bg-page text-ink pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(mobileSchema) }}
      />

      <PageHero
        offset={false}
        title="Bike servicing at your door."
        intro="Servicing and repairs at your home or workplace, in the postcodes listed below."
        image={{ src: MOBILE_WORKSHOP_MEDIA.lifestyleHero.src, alt: MOBILE_WORKSHOP_MEDIA.lifestyleHero.alt, concept: MOBILE_WORKSHOP_MEDIA.lifestyleHero.isConceptual }}
      >
        <Link href="/mobile-bike-shop/book" className="btn btn-primary min-h-[52px] px-7 text-base">Book a mobile service</Link>
        <a href="#coverage-check" className="btn btn-on-dark min-h-[52px] px-7 text-base">Check your postcode</a>
      </PageHero>

      {/* 2. How Peak Bikes Mobile Works (Alternating Image + Progression) */}
      <section className="bg-white border-b border-line py-16 sm:py-24">
        <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-3xl sm:text-5xl font-light tracking-tight text-ink leading-[1.08]">
              Servicing Without Loading Your Car.
            </h2>
            <p className="text-base text-body leading-relaxed">
              We work on your bike in your driveway or workplace car park. You need a safe, flat space where we can park and set up.
            </p>
            <div className="divide-y divide-line border-y border-line">
              {[
                { num: '01', title: 'Verify Postcode & Book', text: 'Confirm coverage, choose your service, and select a date window.' },
                { num: '02', title: 'On-Site Mechanical Work', text: 'We do the work you booked. We ask before fitting parts or doing anything extra.' },
                { num: '03', title: 'Digital Service Record', text: 'If you book with a bike saved in your account, the work is added to its history.' },
              ].map((step) => (
                <div key={step.num} className="py-4 flex items-baseline gap-5">
                  <span className="text-sm font-mono font-semibold text-brand">{step.num}</span>
                  <div>
                    <h3 className="text-base font-medium text-ink">{step.title}</h3>
                    <p className="text-sm text-body mt-0.5">{step.text}</p>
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
      <section className="py-16 sm:py-24 border-b border-line">
        <div className="wrap space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-line">
            <div>
              <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-ink">
                What We Can Do at Your Door
              </h2>
            </div>
            <Link
              href="/mobile-bike-shop/services"
              className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-brand transition-colors"
            >
              View All Mobile Services
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 divide-y divide-line border-b border-line">
            {featuredMobileServices.map((svc) => (
              <Link
                key={svc.id}
                href={`/mobile-bike-shop/book?service=${encodeURIComponent(svc.slug)}`}
                className="group py-5 flex items-center justify-between gap-4 border-t border-line"
              >
                <div className="space-y-1">
                  <h3 className="text-lg font-normal text-ink group-hover:text-brand transition-colors">
                    {svc.name}
                  </h3>
                  <p className="text-sm text-body leading-relaxed">{svc.shortDescription}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted group-hover:text-brand shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. On-Location Work & 5. Workshop-Only Limitations */}
      <section className="bg-white border-b border-line py-16 sm:py-24">
        <div className="wrap space-y-12">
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
            <div className="border-t-2 border-brand pt-6 space-y-4">
              <h3 className="text-2xl font-normal text-ink">
                Driveway &amp; Workplace Ready
              </h3>
              <ul className="space-y-2.5 text-sm text-body">
                {mobileServices.slice(0, 4).map((s) => s.name).map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t-2 border-ink pt-6 space-y-4">
              <h3 className="text-2xl font-normal text-ink">
                In the Workshop
              </h3>
              <p className="text-sm text-body leading-relaxed">
                Some jobs need workshop tools, so we do them at our{' '}
                <Link href="/services" className="text-brand font-medium underline underline-offset-4">
                  Chesterfield Workshop
                </Link>
                :
              </p>
              <ul className="space-y-2 text-sm text-body">
                {workshopOnlyServices.slice(0, 4).map((s) => s.name).map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Minus className="h-4 w-4 text-muted shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Coverage Area & Postcode Checker */}
      <section id="coverage-check" className="py-16 sm:py-24 border-b border-line">
        <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-ink">
              Check Your Postcode
            </h2>
            <p className="text-sm text-body leading-relaxed">
              We visit the postcodes below. If yours is not listed, you can book our Chesterfield workshop.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {areas.map((a) => (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-line bg-white text-sm font-medium text-ink"
                >
                  <MapPin className="h-3 w-3 text-brand" />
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
      <section className="bg-white border-b border-line py-16 sm:py-24">
        <div className="wrap space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-line">
            <div>
              <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-ink">
                Structured On-Site Servicing
              </h2>
            </div>
            <Link
              href="/mobile-bike-shop/service-plans"
              className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-brand transition-colors"
            >
              Compare Plans &amp; Inclusions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-line border border-line">
            {mobilePlans.map((plan) => (
              <div
                key={plan.id}
                className="bg-white p-7 flex flex-col justify-between gap-8"
              >
                <div className="space-y-5">
                  <div className="space-y-1.5 pb-5 border-b border-line">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-2xl font-normal text-ink">{plan.name}</h3>
                      <span className="text-base font-medium text-brand">
                        {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                      </span>
                    </div>
                    <p className="text-sm text-body leading-relaxed">{plan.tagline}</p>
                  </div>
                  <ul className="space-y-2">
                    {plan.inclusions.slice(0, 5).map((inc) => (
                      <li key={inc} className="text-sm text-body flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                  {plan.labourNote && (
                    <p className="text-sm text-muted pt-3 border-t border-line">
                      {plan.labourNote}
                    </p>
                  )}
                </div>
                <Link
                  href={`/mobile-bike-shop/book?plan=${encodeURIComponent(plan.slug)}`}
                  className="btn btn-primary"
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
      <section className="py-16 sm:py-24 border-b border-line">
        <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-3xl font-light tracking-tight text-ink">
              Preparing for Your Appointment
            </h2>
            <p className="text-sm text-body leading-relaxed">
              Clear answers on driveway requirements, parts quotes, and workshop routing.
            </p>
            <Link
              href="/mobile-bike-shop/faq"
              className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-brand"
            >
              Read All FAQs <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-7 divide-y divide-line border-y border-line">
            {MOBILE_FAQS.map((item) => (
              <div key={item.q} className="py-5 space-y-1.5">
                <h3 className="text-base font-medium text-ink">{item.q}</h3>
                <p className="text-sm text-body leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Final Booking CTA */}
      <section className="wrap pt-16 sm:pt-20">
        <div className="rounded-[2px] bg-night p-10 sm:p-16 text-center space-y-6">
          <p className="text-sm font-semibold text-brand-light">
            Peak Bikes Mobile
          </p>
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-light tracking-tight text-white">
            Book your mobile service.
          </h2>
          <p className="text-sm sm:text-base text-on-dark-soft max-w-xl mx-auto">
            Check your postcode, then choose a service and a time.
          </p>
          <div className="pt-2">
            <Link
              href="/mobile-bike-shop/book"
              className="btn btn-primary"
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
