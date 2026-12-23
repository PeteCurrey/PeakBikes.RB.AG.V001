import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import { PageHero } from '@/components/layout/PageHero'
import { PackageCard } from '@/components/services/JobPicker'
import { getWorkshopServices } from '@/lib/services/catalog'
import { isPackage } from '@/lib/services/shared'

export const metadata: Metadata = {
  title: 'Bike service prices | Peak Bikes Chesterfield',
  description: 'Bike service prices at our Chesterfield workshop: what each service includes, what is extra and how long it takes.',
  alternates: { canonical: 'https://peakbikes.co.uk/services/plans' },
}
export const dynamic = 'force-dynamic'

export default async function ServicePlansPage() {
  const packages = ((await getWorkshopServices()) ?? []).filter(isPackage)
  const groups = [
    { title: 'Full services', items: packages.filter((item) => /service|rebuild|check$/.test(item.slug) && !/^(ebike|kids)-/.test(item.slug)) },
    { title: 'Kids and e-bikes', items: packages.filter((item) => /^(ebike|kids)-/.test(item.slug)) },
    { title: 'Inspections', items: packages.filter((item) => /inspection$/.test(item.slug)) },
  ].filter((group) => group.items.length > 0)

  return (
    <div className="pb-24">
      <PageHero
        title="Services and prices"
        intro="Each price covers labour. Parts are extra, and we ask before we fit them."
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Workshop', href: '/services' }, { label: 'Prices' }]}
      >
        <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
        <Link href="/services/repairs" className="btn btn-secondary">See single repairs</Link>
      </PageHero>
      <div className="wrap space-y-14 pt-10 lg:pt-14">
        {groups.length === 0 && <p className="text-body">Our prices are unavailable at the moment. Please try again shortly.</p>}
        {groups.map((group) => (
          <section key={group.title}>
            <h2 className="mb-6 text-2xl font-medium text-ink sm:text-3xl">{group.title}</h2>
            <div className="grid gap-5 lg:grid-cols-2">
              {group.items.map((service) => (
                <PackageCard key={service.slug} service={service} action={
                  <Link href={`/services/workshop-booking?service=${service.slug}`} className="btn btn-primary w-full">Book {service.name}</Link>
                } />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
