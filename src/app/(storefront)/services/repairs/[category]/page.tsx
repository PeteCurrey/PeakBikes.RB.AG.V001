import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { Link } from '@/lib/next-link'
import { PageHero } from '@/components/layout/PageHero'
import { JobList } from '@/components/services/JobPicker'
import { VisitUs } from '@/components/services/VisitUs'
import { getServiceCategories, getWorkshopServices } from '@/lib/services/catalog'
import { repairSummary } from '@/lib/services/pages'
import { isPackage } from '@/lib/services/shared'
import { getPartsLinks } from '@/lib/storefront/product-page'

type Props = { params: Promise<{ category: string }> }

export const generateStaticParams = () => []

const load = cache(async (slug: string) => {
  const [services, categories] = await Promise.all([getWorkshopServices(), getServiceCategories()])
  if (!services || categories.length === 0) throw new Error('The workshop price list is unavailable.')
  const jobs = services.filter((service) => !isPackage(service))
  const used = categories.filter((item) => jobs.some((job) => job.category === item.slug))
  const category = used.find((item) => item.slug === slug)
  return category ? { category, jobs: jobs.filter((job) => job.category === slug), others: used.filter((item) => item !== category) } : null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params
  const found = await load(slug)
  if (!found) return { title: 'Page not found | Peak Bikes', robots: { index: false } }
  return {
    title: `${found.category.name}: Chesterfield prices | Peak Bikes`,
    description: `${found.category.name} at our Chesterfield workshop: ${repairSummary(found.jobs)}. See each price, how long it takes and what is included, then book online.`,
    alternates: { canonical: `/services/repairs/${slug}` },
  }
}

export default async function RepairTypePage({ params }: Props) {
  const { category: slug } = await params
  const [found, partsLinks] = await Promise.all([load(slug), getPartsLinks()])
  if (!found) notFound()

  return (
    <div className="pb-24">
      <PageHero
        title={found.category.name}
        intro={`${repairSummary(found.jobs)}. Prices cover labour. Parts are extra, and we ask before we fit them.`}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Workshop', href: '/services' }, { label: 'Repairs', href: '/services/repairs' }, { label: found.category.name }]}
      >
        <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
        <Link href="/services/plans" className="btn btn-secondary">See full services</Link>
      </PageHero>
      <div className="wrap max-w-5xl space-y-10 pt-10 lg:pt-14">
        <section aria-label="Jobs and prices">
          <h2 className="title-section mb-6">Jobs and prices</h2>
          <JobList services={found.jobs} partsLinks={partsLinks} bookingPath="/services/workshop-booking" />
        </section>
        <VisitUs />
        <nav aria-label="Other repairs">
          <h2 className="text-xl font-medium text-ink">Other repairs</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {found.others.map((item) => <Link key={item.slug} href={`/services/repairs/${item.slug}`} className="chip">{item.name}</Link>)}
          </div>
        </nav>
      </div>
    </div>
  )
}
