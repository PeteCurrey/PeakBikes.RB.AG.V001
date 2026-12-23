import type { Metadata } from 'next'
import React from 'react'
import { redirect } from 'next/navigation'
import { isMobileServiceLive } from '@/config/facts'
import { Link } from '@/lib/next-link'
import { ArrowRight, MapPin } from 'lucide-react'
import { getMobileServiceAreas } from '@/lib/services/areas'
import { MOBILE_WORKSHOP_MEDIA } from '@/lib/services/mobile-media'
import { MobileWorkshopImage } from '@/components/services/MobileWorkshopImage'
import { PostcodeChecker } from '@/components/services/PostcodeChecker'

export const metadata: Metadata = {
  title: 'Mobile Service Coverage Areas | Peak Bikes Mobile',
  description:
    'Check if your postcode is covered by Peak Bikes Mobile across Chesterfield, North Derbyshire, and Peak District edge zones.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/areas' },
}

export const dynamic = 'force-dynamic'

export default async function MobileServiceAreasPage() {
  if (!isMobileServiceLive()) redirect('/mobile-bike-shop')
  const areas = await getMobileServiceAreas()

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-14 pb-24 space-y-14">
      <header className="border-b border-white/10 pb-10 space-y-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent">
          Geographic Coverage
        </p>
        <h1 className="pb-title text-4xl sm:text-5xl text-av-ivory max-w-3xl">
          Confirmed Mobile Service Areas
        </h1>
        <p className="text-sm sm:text-base text-av-mist max-w-2xl leading-relaxed">
          We visit only the areas listed below. Enter your postcode to check yours and see any travel charge.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <PostcodeChecker />
        </div>
        <div className="lg:col-span-5">
          <MobileWorkshopImage
            asset={MOBILE_WORKSHOP_MEDIA.sideProfile}
            showCaption
            sizes="(max-width: 1024px) 100vw, 40vw"
          />
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="text-2xl font-light text-av-ivory">Active Coverage Zones</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {areas.map((area) => (
            <div
              key={area.id}
              className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm text-av-accent">
                  <MapPin className="h-4 w-4" />
                  {area.postcodePrefix}
                </span>
                <span className="text-xs text-av-mist">
                  {area.travelSurchargeGbp > 0
                    ? `Surcharge: £${area.travelSurchargeGbp.toFixed(2)}`
                    : 'No travel surcharge'}
                </span>
              </div>
              <h3 className="text-lg font-light text-av-ivory">{area.zoneName}</h3>
              {area.townsCovered && (
                <p className="text-xs text-av-mist">Towns: {area.townsCovered}</p>
              )}
              {area.minimumBookingGbp !== null && (
                <p className="text-[11px] text-av-graphite">
                  Minimum booking value: £{area.minimumBookingGbp.toFixed(2)}
                </p>
              )}
              {area.notes && <p className="text-[11px] text-av-graphite">{area.notes}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-[2px] border border-white/10 bg-[#060A14]/70 p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-light text-av-ivory">Outside our mobile radius?</h3>
          <p className="text-xs text-av-mist mt-1">
            You can always book your bike directly into our Chesterfield workshop at Unit 2 Old Brick Works Lane, S41 7JD.
          </p>
        </div>
        <Link
          href="/services/workshop-booking"
          className="inline-flex items-center gap-2 rounded-[2px] border border-white/20 px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-ivory hover:border-av-accent transition-colors shrink-0"
        >
          Book Chesterfield Workshop
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  )
}
