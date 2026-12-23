import type { Metadata } from 'next'
import BrandsPage from '@/views/BrandsPage.jsx'
import { getCatalogueCounts, getPublishedStorefrontBrands } from '@/lib/storefront/catalogue'

export const metadata: Metadata = {
  title: 'Bike and component brands | Peak Bikes',
  description: 'The bike and component brands Peak Bikes lists in Chesterfield, with the products we can supply from each.',
  alternates: { canonical: '/brands' },
}

export default async function Page() {
  const [{ brands }, rows] = await Promise.all([getPublishedStorefrontBrands(), getCatalogueCounts()])
  const counts: Record<string, number> = {}
  for (const row of rows) if (row.brand_slug) counts[row.brand_slug] = (counts[row.brand_slug] ?? 0) + row.products
  return <BrandsPage brands={brands} counts={counts} />
}
