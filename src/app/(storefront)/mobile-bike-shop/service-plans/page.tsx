import type { Metadata } from 'next'
import React from 'react'
import { redirect } from 'next/navigation'
import { isMobileServiceLive } from '@/config/facts'
import { Link } from '@/lib/next-link'
import { ArrowRight, CheckCircle2, Info, XCircle } from 'lucide-react'
import {
  formatServiceDuration,
  formatServicePrice,
  getServicePlans,
} from '@/lib/services/catalog'
import { MOBILE_WORKSHOP_MEDIA } from '@/lib/services/mobile-media'
import { MobileWorkshopImage } from '@/components/services/MobileWorkshopImage'
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'Mobile Service Plans | Peak Bikes Mobile',
  description:
    'Compare our bike service plans at your home or workplace, with what each one includes.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/service-plans' },
}

export const dynamic = 'force-dynamic'

export default async function MobileServicePlansPage() {
  if (!isMobileServiceLive()) redirect('/mobile-bike-shop')
  const mobilePlans = await getServicePlans('mobile')

  return (
    <>
      <PageHero
        title="Mobile service plans"
        intro="Each plan covers labour for one visit. Parts are extra, and we ask before we fit them."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Mobile', href: '/mobile-bike-shop' }, { label: 'Service plans' }]}
        offset={false}
      />
    <div className="wrap pt-10 lg:pt-14 pb-24 space-y-16">

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MobileWorkshopImage
          asset={MOBILE_WORKSHOP_MEDIA.customerHome}
          showCaption
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
        <MobileWorkshopImage
          asset={MOBILE_WORKSHOP_MEDIA.interiorTools}
          showCaption
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {mobilePlans.map((plan) => (
          <article
            key={plan.id}
            className="rounded-[2px] border border-line bg-surface p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-line pb-5">
                <div>
                  <h2 className="text-2xl font-normal text-ink">{plan.name}</h2>
                  <p className="text-sm text-body mt-1">{plan.tagline}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm text-brand">
                    {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                  </p>
                  <p className="text-sm text-muted mt-0.5">
                    {formatServiceDuration(plan.estimatedDurationMinutes, plan.isDurationConfirmed)}
                  </p>
                </div>
              </div>

              <div className="text-sm space-y-2">
                <p>
                  <span className="text-muted">Best for: </span>
                  <span className="text-body">{plan.intendedCustomer}</span>
                </p>
                <p>
                  <span className="text-muted">Frequency: </span>
                  <span className="text-body">{plan.recommendedFrequency}</span>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-sm text-ink">Included Labour</p>
                <ul className="space-y-1.5">
                  {plan.inclusions.map((inc) => (
                    <li key={inc} className="text-sm text-body flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-sm text-muted">Exclusions</p>
                <ul className="space-y-1.5">
                  {plan.exclusions.map((exc) => (
                    <li key={exc} className="text-sm text-muted flex items-start gap-2">
                      <XCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{exc}</span>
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
              href={`/mobile-bike-shop/book?plan=${encodeURIComponent(plan.slug)}`}
              className="btn btn-primary"
            >
              Book {plan.name}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </article>
        ))}
      </div>

    </div>
    </>
  )
}
