import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, CheckCircle2, Info, XCircle } from 'lucide-react'
import {
  formatServiceDuration,
  formatServicePrice,
  getServicePlans,
} from '@/lib/services/catalog'

export const metadata: Metadata = {
  title: 'Bicycle Service Plans & Packages | Peak Bikes',
  description:
    'Compare Peak Bikes Essential, Performance, Complete, and Premium Overhaul service plans for workshop and mobile bicycle servicing.',
  alternates: { canonical: 'https://peakbikes.co.uk/services/plans' },
}

export const dynamic = 'force-dynamic'

export default async function ServicePlansPage() {
  const [workshopPlans, mobilePlans] = await Promise.all([
    getServicePlans('workshop'),
    getServicePlans('mobile'),
  ])

  return (
    <div className="pt-[112px] pb-24">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-16">
        <header className="relative overflow-hidden rounded-[4px] border border-white/10 p-8 sm:p-12">
          <img
            src="/images/mobile-workshop/webp/03-rear-doors-open-workshop.webp"
            alt="Peak Bikes workshop and mobile service van"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#17191B]/90 via-[#17191B]/70 to-[#17191B]/40" />
          <div className="relative z-10 space-y-4">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#739376] font-semibold">
              Workshop &amp; Mobile Service Plans
            </p>
            <h1 className="pb-title text-4xl sm:text-5xl lg:text-6xl text-white max-w-3xl">
              Structured Bicycle Servicing Plans
            </h1>
            <p className="text-sm sm:text-base text-[#E5E5E2] max-w-2xl leading-relaxed">
              Every plan clearly separates included mechanical labour from replacement parts and consumables. Workshop and mobile plans are priced and scheduled independently according to operational capability.
            </p>
          </div>
        </header>

        {/* Workshop Plans */}
        <section className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent">
                Chesterfield Service Centre
              </p>
              <h2 className="text-2xl sm:text-3xl font-light text-av-ivory mt-1">
                Workshop Service Plans
              </h2>
            </div>
            <Link
              href="/mobile-bike-shop/service-plans"
              className="text-xs uppercase tracking-[0.14em] text-av-accent hover:underline"
            >
              View Mobile Service Plans →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {workshopPlans.map((plan) => (
              <article
                key={plan.id}
                className="rounded-[2px] border border-white/10 bg-[#111A2E]/75 p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <h3 className="text-2xl font-light text-av-ivory">{plan.name}</h3>
                      <p className="text-sm text-av-mist mt-1">{plan.tagline}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-base text-av-accent">
                        {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                      </p>
                      <p className="text-[11px] text-av-graphite mt-0.5">
                        {formatServiceDuration(plan.estimatedDurationMinutes, plan.isDurationConfirmed)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="uppercase tracking-[0.12em] text-av-graphite">Intended Rider</p>
                      <p className="text-av-mist mt-1">{plan.intendedCustomer}</p>
                    </div>
                    <div>
                      <p className="uppercase tracking-[0.12em] text-av-graphite">Recommended Frequency</p>
                      <p className="text-av-mist mt-1">{plan.recommendedFrequency}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-av-ivory">
                      Included Inspection &amp; Labour
                    </p>
                    <ul className="space-y-1.5">
                      {plan.inclusions.map((item) => (
                        <li key={item} className="text-xs text-av-mist flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-av-accent shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-av-graphite">
                      Exclusions &amp; Separate Charges
                    </p>
                    <ul className="space-y-1.5">
                      {plan.exclusions.map((item) => (
                        <li key={item} className="text-xs text-av-graphite flex items-start gap-2">
                          <XCircle className="h-3.5 w-3.5 text-av-graphite shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-[2px] border border-white/10 bg-[#060A14]/60 p-3 text-xs text-av-mist flex items-start gap-2">
                    <Info className="h-4 w-4 text-av-accent shrink-0 mt-0.5" />
                    <span>{plan.labourNote}</span>
                  </div>
                </div>

                <Link
                  href={`/services/workshop-booking?plan=${encodeURIComponent(plan.slug)}`}
                  className="inline-flex items-center justify-center gap-2 rounded-[2px] bg-av-accent px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
                >
                  Book {plan.name} (Workshop)
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* Mobile Plans Summary */}
        <section className="border-t border-white/10 pt-14 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent">
                Doorstep Servicing
              </p>
              <h2 className="text-2xl font-light text-av-ivory mt-1">
                Mobile Service Plans ({mobilePlans.length} Tiers)
              </h2>
              <p className="text-xs text-av-mist mt-1">
                Performed at your home or workplace. Workshop-only frame-up strip-downs and specialist damper rebuilds remain exclusive to our Chesterfield workshop.
              </p>
            </div>
            <Link
              href="/mobile-bike-shop/service-plans"
              className="inline-flex items-center gap-2 rounded-[2px] border border-av-accent/60 bg-av-accent/10 px-5 py-2.5 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors"
            >
              Compare Mobile Plans
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
