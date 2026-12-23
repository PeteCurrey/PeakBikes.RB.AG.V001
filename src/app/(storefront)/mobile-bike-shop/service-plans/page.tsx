import type { Metadata } from 'next'
import React from 'react'
import { redirect } from 'next/navigation'
import { Link } from '@/lib/next-link'
import { PageHero } from '@/components/layout/PageHero'
import { PackageCard } from '@/components/services/JobPicker'
import { isMobileServiceLive } from '@/config/facts'
import { getMobileServiceAreas } from '@/lib/services/areas'
import { getWorkshopServices } from '@/lib/services/catalog'
import { gbp, isPackage } from '@/lib/services/shared'

export const metadata: Metadata = {
  title: 'Mobile bike service prices | Peak Bikes',
  description: 'Prices for a bike service at your home or workplace, with what each one includes and the call-out fee.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/service-plans' },
}
export const dynamic = 'force-dynamic'

export default async function MobileServicePlansPage() {
  if (!isMobileServiceLive()) redirect('/mobile-bike-shop')
  const [services, areas] = await Promise.all([getWorkshopServices(), getMobileServiceAreas()])
  const packages = (services ?? []).filter((service) => isPackage(service) && service.mobile)
  return (
    <div className="pb-24">
      <PageHero title="Mobile service prices" intro="The same prices as our workshop, plus one call-out fee for each visit. Parts are extra." offset={false}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Mobile', href: '/mobile-bike-shop' }, { label: 'Prices' }]} />
      <div className="wrap space-y-12 pt-10 lg:pt-14">
        {packages.length > 0 && <h2 className="text-2xl font-medium text-ink">Full services</h2>}
        <div className="!mt-5 grid gap-5 lg:grid-cols-2">
          {packages.map((service) => (
            <PackageCard key={service.slug} service={service} action={
              <Link href={`/mobile-bike-shop/book?service=${service.slug}`} className="btn btn-primary w-full">Book {service.name}</Link>
            } />
          ))}
        </div>
        <section>
          <h2 className="mb-4 text-2xl font-medium text-ink">Call-out fees</h2>
          <table className="w-full max-w-xl text-left text-base">
            <thead><tr className="border-b border-line-strong"><th className="py-3 font-medium">Postcode</th><th className="py-3 font-medium">Call-out fee</th><th className="py-3 font-medium">Least labour for a visit</th></tr></thead>
            <tbody>{areas.map((area) => (
              <tr key={area.id} className="border-b border-line">
                <td className="py-3">{area.postcodePrefix}</td><td className="py-3">{gbp(area.travelSurchargeGbp)}</td><td className="py-3">{area.minimumBookingGbp === null ? 'None' : gbp(area.minimumBookingGbp)}</td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      </div>
    </div>
  )
}
