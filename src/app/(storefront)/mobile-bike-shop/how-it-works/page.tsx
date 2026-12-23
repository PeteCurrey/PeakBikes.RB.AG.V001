import type { Metadata } from 'next'
import React from 'react'
import { redirect } from 'next/navigation'
import { isMobileServiceLive } from '@/config/facts'
import { Link } from '@/lib/next-link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { MOBILE_WORKSHOP_MEDIA } from '@/lib/services/mobile-media'
import { MobileWorkshopImage } from '@/components/services/MobileWorkshopImage'
import { PageHero } from '@/components/layout/PageHero'

export const metadata: Metadata = {
  title: 'How Mobile Bike Servicing Works | Peak Bikes Mobile',
  description:
    'Learn how Peak Bikes Mobile works in three steps: Book online, we arrive at your home or workplace, and ride away safely.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/how-it-works' },
}

export default function MobileHowItWorksPage() {
  if (!isMobileServiceLive()) redirect('/mobile-bike-shop')
  return (
    <>
      <PageHero
        title="How the mobile service works"
        intro="What to expect, from booking to handover."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Mobile', href: '/mobile-bike-shop' }, { label: 'How it works' }]}
        offset={false}
      />
    <div className="wrap pt-10 lg:pt-14 pb-24 space-y-16">

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          {
            step: '01 – BOOK',
            asset: MOBILE_WORKSHOP_MEDIA.sideProfile,
            title: 'Select your bicycle, service, and location',
            points: [
              'Choose a saved bike from your Peak Bikes Garage or enter your bike details.',
              'Verify your postcode against our confirmed Derbyshire coverage zones.',
              'Pick an available mobile appointment window or submit a booking request.',
              'Share parking or access instructions (driveway, office car park, gate code).',
            ],
          },
          {
            step: '02 – WE ARRIVE',
            asset: MOBILE_WORKSHOP_MEDIA.workplaceService,
            title: 'We work on your bike',
            points: [
              'Our mechanic arrives within your confirmed appointment window.',
              'We need a safe, flat space to park and set up.',
              'We do the work you booked.',
              'Any worn parts requiring replacement are quoted for your approval before fitting.',
            ],
          },
          {
            step: '03 – RIDE',
            asset: MOBILE_WORKSHOP_MEDIA.lifestyleHero,
            title: 'Handover and service history',
            points: [
              'We check the bike with you before we leave.',
              'We tell you what we did and what will need attention soon.',
              'If you booked with a bike saved in your account, the work is added to its history.',
              'If the bike needs the workshop, we agree the next step with you.',
            ],
          },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-[2px] border border-line bg-surface overflow-hidden flex flex-col"
          >
            <MobileWorkshopImage
              asset={item.asset}
              className="border-0 border-b border-line rounded-none"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
            <div className="p-8 space-y-5 flex-1">
              <p className="text-sm text-brand">{item.step}</p>
              <h2 className="text-2xl font-normal text-ink">{item.title}</h2>
              <ul className="space-y-3 pt-2 border-t border-line">
                {item.points.map((pt) => (
                  <li key={pt} className="text-sm text-body flex items-start gap-2.5 leading-relaxed">
                    <CheckCircle2 className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        <Link
          href="/mobile-bike-shop/book"
          className="btn btn-primary"
        >
          Book Your Mobile Service
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/mobile-bike-shop/areas"
          className="btn btn-secondary"
        >
          Check Coverage Areas
        </Link>
      </div>
    </div>
    </>
  )
}
