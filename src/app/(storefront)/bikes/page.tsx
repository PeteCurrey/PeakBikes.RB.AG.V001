import type { Metadata } from 'next'
import { BikesLandingView } from '@/components/editorial/BikesLandingView'
import { sectionRobots } from '@/components/shop/ShopList'
import { searchCatalogue } from '@/lib/storefront/catalogue'
import { pickFeatured } from '@/lib/storefront/featured'
import { getPublishedMerchandisingPage } from '@/lib/storefront/merchandising'

const metadata: Metadata = {
  title: 'Shop Bikes | Mountain, Road, Gravel, Electric & Kids | Peak Bikes',
  description:
    'Mountain, electric, road, gravel and kids’ bikes, with buying guides to help you choose.',
  alternates: {
    canonical: '/bikes',
  },
  openGraph: {
    title: 'Find Your Next Ride | Peak Bikes',
    description:
      'From technical mountain trails to open-road adventures, discover the bikes built for the way you ride.',
    url: '/bikes',
    type: 'website',
  },
}

export const generateMetadata = async (): Promise<Metadata> => ({ ...metadata, robots: await sectionRobots('/bikes') })

export default async function BikesPage() {
  const [cmsOverride, found] = await Promise.all([getPublishedMerchandisingPage('bikes'), searchCatalogue({ types: ['bicycle'], limit: 4 })])
  const featured = await pickFeatured(found.products, cmsOverride)
  return (
    <BikesLandingView cmsOverride={cmsOverride} featured={featured} />
  )
}
