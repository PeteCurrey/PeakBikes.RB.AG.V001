import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight, CheckCircle2, Info, XCircle } from 'lucide-react'
import {
  formatServiceDuration,
  formatServicePrice,
  getServicePlans,
} from '@/lib/services/catalog'
import { isMobileServiceLive } from '@/config/facts'
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'Bicycle Service Plans & Packages | Peak Bikes',
  description:
    'Compare Peak Bikes workshop service plans: what each one includes, what is extra and how to book.',
  alternates: { canonical: 'https://peakbikes.co.uk/services/plans' },
}

export const dynamic = 'force-dynamic'

export default async function ServicePlansPage() {
  const workshopPlans = await getServicePlans('workshop')
  const mobileLive = isMobileServiceLive()

  return (
    <div className="pb-24">
      <PageHero
        title="Service plans"
        intro="Each plan lists the labour it includes. Parts are extra, and we ask before we fit them."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Workshop', href: '/services' }, { label: 'Service plans' }]}
      >
        <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
        <Link href="/services/repairs" className="btn btn-secondary">See single repairs</Link>
      </PageHero>
      <div className="wrap pt-10 lg:pt-14 space-y-16">

        {/* Workshop Plans */}
        <section className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-light text-ink mt-1">
                In our workshop
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {workshopPlans.map((plan) => (
              <article
                key={plan.id}
                className="rounded-[2px] border border-line bg-surface p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                    <div>
                      <h3 className="text-2xl font-normal text-ink">{plan.name}</h3>
                      <p className="text-sm text-body mt-1">{plan.tagline}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-base text-brand">
                        {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                      </p>
                      <p className="text-sm text-muted mt-0.5">
                        {formatServiceDuration(plan.estimatedDurationMinutes, plan.isDurationConfirmed)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted">Best for</p>
                      <p className="text-body mt-1">{plan.intendedCustomer}</p>
                    </div>
                    <div>
                      <p className="text-muted">How often</p>
                      <p className="text-body mt-1">{plan.recommendedFrequency}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm text-ink">
                      Includes
                    </p>
                    <ul className="space-y-1.5">
                      {plan.inclusions.map((item) => (
                        <li key={item} className="text-sm text-body flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm text-muted">
                      Charged separately
                    </p>
                    <ul className="space-y-1.5">
                      {plan.exclusions.map((item) => (
                        <li key={item} className="text-sm text-muted flex items-start gap-2">
                          <XCircle className="h-3.5 w-3.5 text-muted shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-[2px] border border-line bg-page p-3 text-sm text-body flex items-start gap-2">
                    <Info className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                    <span>{plan.labourNote}</span>
                  </div>
                </div>

                <Link
                  href={`/services/workshop-booking?plan=${encodeURIComponent(plan.slug)}`}
                  className="btn btn-primary"
                >
                  Book {plan.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        {mobileLive && (
          <section className="border-t border-line pt-14 space-y-4">
            <h2 className="text-2xl font-normal text-ink">Mobile service plans</h2>
            <p className="text-sm text-body">We can also do some services at your home or workplace.</p>
            <Link
              href="/mobile-bike-shop/service-plans"
              className="inline-flex items-center gap-2 text-sm text-brand underline underline-offset-4"
            >
              Compare mobile plans
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        )}
      </div>
    </div>
  )
}
