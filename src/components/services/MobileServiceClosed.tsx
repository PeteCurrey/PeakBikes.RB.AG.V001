import React from 'react'
import { ArrowRight, MapPin } from 'lucide-react'
import { MOBILE_POSTCODES } from '@/config/facts'
import { Link } from '@/lib/next-link'
import { MOBILE_WORKSHOP_MEDIA } from '@/lib/services/mobile-media'
import { MobileWorkshopImage } from './MobileWorkshopImage'

/** Shown while mobile bookings are switched off (see isMobileServiceLive). */
export function MobileServiceClosed() {
  return (
    <div className="bg-[#F7F7F5] text-[#17191B]">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-10">
        <div className="space-y-6">
          <p className="text-sm font-semibold text-[#4A6B4E]">Peak Bikes Mobile</p>
          <h1 className="text-4xl font-light leading-tight tracking-tight sm:text-5xl">
            Mobile bookings are not open yet
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-[#373B3E]">
            We plan to service bikes at homes and workplaces around Chesterfield. Until then, you can book your bike
            into our workshop.
          </p>
          <Link
            href="/services/workshop-booking"
            className="inline-flex min-h-[48px] items-center gap-2.5 rounded-[2px] bg-[#17191B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4A6B4E]"
          >
            Book the Workshop
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
          <div className="border-t border-[#E5E5E2] pt-6">
            <h2 className="text-lg font-medium">Areas we plan to cover</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {MOBILE_POSTCODES.map((code) => (
                <li
                  key={code}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#E5E5E2] bg-white px-3 py-1.5 text-sm font-medium"
                >
                  <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-[#4A6B4E]" />
                  {code}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <MobileWorkshopImage
          asset={MOBILE_WORKSHOP_MEDIA.sideProfile}
          priority
          showCaption
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>
    </div>
  )
}
