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
import { WORKSHOP_ADDRESS_LINE, isMobileServiceLive } from '@/config/facts'
import { ConceptLabel } from '@/components/ui/ConceptLabel'
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'Chesterfield Bicycle Workshop & Servicing | Peak Bikes',
  description:
    'Bike servicing and repairs at our Chesterfield workshop, Unit 2 Old Brick Works Lane. Compare plans and book online.',
  alternates: { canonical: 'https://peakbikes.co.uk/services' },
}

export const dynamic = 'force-dynamic'

const WORKSHOP_CAPABILITIES = [
  { code: '01', title: 'Servicing and safety checks', detail: 'Bolts, brakes, gears, tyres and bearings checked and adjusted.' },
  { code: '02', title: 'Gears and drivetrain', detail: 'Gear adjustment, chain wear checks, and chains and cassettes fitted.' },
  { code: '03', title: 'Brakes', detail: 'Pads and rotors checked, calipers aligned and hydraulic brakes bled.' },
  { code: '04', title: 'Tyres and wheels', detail: 'Punctures, tubeless setup, spokes and wheel truing.' },
  { code: '05', title: 'Bearings and basic suspension care', detail: 'Headsets, bottom brackets and pivot bearings, plus basic fork and shock care.' },
  { code: '06', title: 'E-bikes and boxed bikes', detail: 'Mechanical work on e-bikes, and boxed bikes assembled. We do not work on motors or batteries.' },
]

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Choose a service and book',
    description:
      'Choose a tiered workshop plan or specific repair online, specify your bike model, and reserve a drop-off date.',
  },
  {
    step: '02',
    title: 'Assessment',
    description:
      'We check your bike and note any worn parts or extra work it needs.',
  },
  {
    step: '03',
    title: 'You approve any parts',
    description:
      'We send you a price for any parts or extra work, and wait for your answer before we go ahead.',
  },
  {
    step: '04',
    title: 'Collection',
    description:
      'We tell you when your bike is ready. If you saved it in your account, the work is added to its history.',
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
    areaServed: ['Chesterfield'],
    url: 'https://peakbikes.co.uk/services',
  }

  return (
    <div className="bg-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />

      <PageHero
        title="Precision behind every ride."
        intro="Bike servicing and repairs at our Chesterfield workshop."
        image={{ src: MEDIA_REGISTRY.workshopHero.src, alt: MEDIA_REGISTRY.workshopHero.alt, concept: true }}
      >
        <Link href="/services/workshop-booking" className="btn btn-primary min-h-[52px] px-7 text-base">Book a service</Link>
        <Link href="/services/plans" className="btn btn-on-dark min-h-[52px] px-7 text-base">See service plans</Link>
      </PageHero>

      {/* 2. Our Workshop and Approach (Alternating Image + Text) */}
      <section className="bg-white border-b border-line py-16 sm:py-24">
        <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h2 className="text-3xl sm:text-5xl font-light tracking-tight text-ink leading-[1.08]">
              Servicing and repairs in Chesterfield
            </h2>
            <p className="text-base text-body leading-relaxed">
              Our workshop is at Unit 2 Old Brick Works Lane. We take on everything from a quick adjustment to a complete strip and rebuild.
            </p>
            {isMobileServiceLive() && (
              <p className="text-sm text-muted leading-relaxed">
                Prefer us to come to you? See our{' '}
                <Link href="/mobile-bike-shop" className="text-brand font-medium underline underline-offset-4">
                  mobile service
                </Link>
                .
              </p>
            )}
          </div>
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[2px] border border-line bg-night">
              <img
                src={MEDIA_REGISTRY.staffOperations.src}
                alt={MEDIA_REGISTRY.staffOperations.alt}
                width={MEDIA_REGISTRY.staffOperations.width}
                height={MEDIA_REGISTRY.staffOperations.height}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <ConceptLabel className="right-3 top-3" />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Specialist Service Capabilities (Editorial Specification Rows + Image) */}
      <section className="py-16 sm:py-24 border-b border-line">
        <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
            <div className="space-y-3">
              <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-ink">
                What we work on
              </h2>
              <p className="text-sm text-body leading-relaxed">
                See the full list for each job and what it involves.
              </p>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] border border-line bg-night">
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
              className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-brand transition-colors"
            >
              See every repair
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-7 divide-y divide-line border-y border-line bg-white px-6 sm:px-8">
            {WORKSHOP_CAPABILITIES.map((item) => (
              <div key={item.code} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                <span className="sm:col-span-1 text-sm font-mono text-muted">{item.code}</span>
                <h3 className="sm:col-span-5 text-lg font-normal text-ink">{item.title}</h3>
                <p className="sm:col-span-6 text-sm text-body leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Service Plan Comparison */}
      <section className="bg-white border-b border-line py-16 sm:py-24">
        <div className="wrap space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-line">
            <div>
              <h2 className="text-3xl sm:text-5xl font-light tracking-tight text-ink">
                Compare our service plans
              </h2>
            </div>
            <Link
              href="/services/plans"
              className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-brand transition-colors"
            >
              See everything each plan includes
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-px bg-line border border-line">
            {workshopPlans.map((plan) => (
              <div
                key={plan.id}
                className="bg-white p-7 flex flex-col justify-between gap-8"
              >
                <div className="space-y-5">
                  <div className="space-y-1.5 pb-5 border-b border-line">
                    <h3 className="text-2xl font-normal text-ink">{plan.name}</h3>
                    <p className="text-lg font-medium text-ink pt-1">
                      {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                    </p>
                    <p className="text-sm text-body leading-relaxed pt-1">{plan.tagline}</p>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-sm font-semibold text-muted">
                      Includes
                    </p>
                    <ul className="space-y-2">
                      {plan.inclusions.slice(0, 4).map((inc) => (
                        <li key={inc} className="text-sm text-body flex items-start gap-2">
                          <Check className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>

                <Link
                  href={`/services/workshop-booking?plan=${encodeURIComponent(plan.slug)}`}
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

      {/* 5. How the Service Process Works */}
      <section className="py-16 sm:py-24 border-b border-line">
        <div className="wrap space-y-10">
          <div>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-ink">
              From drop-off to collection
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {PROCESS_STEPS.map((s) => (
              <div key={s.step} className="border-t-2 border-ink pt-5 space-y-2.5">
                <span className="text-sm font-mono text-brand font-semibold">{s.step}</span>
                <h3 className="text-lg font-medium text-ink">{s.title}</h3>
                <p className="text-sm text-body leading-relaxed">{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Parts Approval & Transparency (Alternating Text + Image) */}
      <section className="bg-white border-b border-line py-16 sm:py-24">
        <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[2px] border border-line bg-night">
              <img
                src={MEDIA_REGISTRY.supplierWorkshop.src}
                alt={MEDIA_REGISTRY.supplierWorkshop.alt}
                width={MEDIA_REGISTRY.supplierWorkshop.width}
                height={MEDIA_REGISTRY.supplierWorkshop.height}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <ConceptLabel className="right-3 top-3" />
            </div>
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-ink">
              You approve parts and extra work first
            </h2>
            <p className="text-base text-body leading-relaxed">
              Service prices cover labour. If your bike needs pads, bearings, cables, a chain or sealant, we send you the price and wait for your approval.
            </p>
            <p className="text-sm text-muted leading-relaxed">
              If you book with a bike saved in your account, the finished work is added to its history.
            </p>
          </div>
        </div>
      </section>

      {/* Where to find us */}
      <section className="bg-night text-white">
        <div className="wrap flex flex-col gap-8 py-14 lg:flex-row lg:items-end lg:justify-between lg:py-20">
          <div>
            <h2 className="title-section">Bring your bike to Chesterfield</h2>
            <p className="mt-3 text-lg text-on-dark-soft">{WORKSHOP_ADDRESS_LINE}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/services/workshop-booking" className="btn btn-primary min-h-[52px] px-7 text-base">Book a service</Link>
            <Link href="/services/plans" className="btn btn-on-dark min-h-[52px] px-7 text-base">Compare plans</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
