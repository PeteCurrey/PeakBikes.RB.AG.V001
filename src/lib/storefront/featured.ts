import { getProductsBySlugs, type StorefrontProduct } from './catalogue'
import type { PublishedStorefrontPageOverride } from './merchandising'

/** Products chosen in admin, or the ones found when none are chosen. */
export async function pickFeatured(found: StorefrontProduct[], cms: PublishedStorefrontPageOverride | null) {
  const block = cms?.blocks?.find((item) => item.type === 'featured_product_showcase' && item.visible !== false)
  const chosen = await getProductsBySlugs(block?.productSlugs ?? [])
  return chosen.length > 0 ? chosen : found
}
