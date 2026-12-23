import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import InfoPage, { INFO_PAGES, isInfoPage } from '@/views/InfoPage'

type PageProps = { params: Promise<{ slug: string }> }

/** These topics have one full page each. The short address leads there. */
const REDIRECTS: Record<string, string> = {
  delivery: '/legal/shipping-delivery',
  returns: '/legal/returns-refunds',
  warranty: '/legal/warranty',
  sizing: '/info/advice',
}

export const generateStaticParams = () => Object.keys(INFO_PAGES).map((slug) => ({ slug }))

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  if (!isInfoPage(slug)) return { title: 'Page Not Found | Peak Bikes', robots: { index: false } }
  const { title, description } = INFO_PAGES[slug]
  return {
    title: title.includes('Peak Bikes') ? title : `${title} | Peak Bikes`,
    description,
    alternates: { canonical: `/info/${slug}` },
  }
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params
  if (Object.hasOwn(REDIRECTS, slug)) permanentRedirect(REDIRECTS[slug])
  if (!isInfoPage(slug)) notFound()
  return <InfoPage slug={slug} />
}
