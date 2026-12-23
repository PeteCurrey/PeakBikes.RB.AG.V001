import BrandsPage from '@/views/BrandsPage.jsx'
import { getCatalogueCounts, getPublishedStorefrontBrands } from '@/lib/storefront/catalogue'

export default async function Page() {
  const [{ brands }, rows] = await Promise.all([getPublishedStorefrontBrands(), getCatalogueCounts()])
  const counts: Record<string, number> = {}
  for (const row of rows) if (row.brand_slug) counts[row.brand_slug] = (counts[row.brand_slug] ?? 0) + row.products
  return <BrandsPage brands={brands} counts={counts} />
}
