import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { Link } from '@/lib/next-link'
import { PageHero } from '@/components/layout/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { ServiceDetails } from '@/components/services/JobPicker'
import { VisitUs } from '@/components/services/VisitUs'
import { getWorkshopServices } from '@/lib/services/catalog'
import { formatServiceDuration, formatServicePrice, formatSlotDay, formatSlotTime, isPackage } from '@/lib/services/shared'
import { getNextSlot } from '@/lib/services/slots'
import { serviceJsonLd } from '@/lib/storefront/structured-data'

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = () => []

const loadPackages = cache(async () => {
  const services = await getWorkshopServices()
  // An error page is not stored, so a short fault never turns a real service into a 404
  if (!services) throw new Error('The workshop price list is unavailable.')
  return services.filter(isPackage)
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const service = (await loadPackages()).find((item) => item.slug === slug)
  if (!service) return { title: 'Page not found | Peak Bikes', robots: { index: false } }
  return {
    title: `${service.name} in Chesterfield, ${formatServicePrice(service)} | Peak Bikes`,
    description: `${service.summary} ${formatServicePrice(service)} at our Chesterfield workshop. See what is included and book online.`,
    alternates: { canonical: `/services/${slug}` },
  }
}

export default async function PackagePage({ params }: Props) {
  const { slug } = await params
  const packages = await loadPackages()
  const service = packages.find((item) => item.slug === slug)
  if (!service) notFound()
  const next = await getNextSlot(service.maxMinutes!)
  const book = `/services/workshop-booking?service=${service.slug}`

  return (
    <div className="pb-24">
      <JsonLd data={serviceJsonLd({ name: service.name, summary: service.summary, path: `/services/${service.slug}`, priceGbp: service.priceGbp, isFrom: service.priceType === 'from' })} />
      <PageHero
        title={service.name}
        intro={service.summary}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Workshop', href: '/services' }, { label: 'Prices', href: '/services/plans' }, { label: service.name }]}
      >
        <Link href={book} className="btn btn-primary">Book {service.name}</Link>
        <Link href="/services/plans" className="btn btn-secondary">Compare services</Link>
      </PageHero>
      <div className="wrap grid gap-6 pt-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10 lg:pt-14">
        <section aria-label="What you get" className="self-start rounded border border-line bg-surface p-5 sm:p-8">
          <h2 className="text-2xl font-medium text-ink">{formatServicePrice(service)}{service.priceType !== 'free' && ', parts extra'}</h2>
          <p className="mb-6 mt-2 text-body">
            Allow {formatServiceDuration(service)} of workshop time.
            {next && <> Next free slot: <strong className="font-medium text-ink">{formatSlotDay(next)} at {formatSlotTime(next)}</strong>.</>}
          </p>
          <ServiceDetails service={service} />
          <p className="mt-6 border-t border-line pt-5 text-body">If your bike needs parts or extra work, we send you the price and wait for your answer.</p>
        </section>
        <div className="space-y-6">
          <VisitUs />
          <nav aria-label="Other services" className="rounded border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-xl font-medium text-ink">Other services</h2>
            <ul className="mt-2">
              {packages.filter((item) => item !== service).map((item) => (
                <li key={item.slug}>
                  <Link href={`/services/${item.slug}`} className="flex min-h-[44px] items-center justify-between gap-4 text-body hover:text-brand">
                    <span className="underline underline-offset-4">{item.name}</span><span>{formatServicePrice(item)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </div>
  )
}
