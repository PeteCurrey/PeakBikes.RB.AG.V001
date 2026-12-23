import { getDeliveryRules } from '@/lib/checkout/rules'
import { addDays, fittingKinds } from '@/lib/checkout/basket'
import { getWorkshopServices } from '@/lib/services/catalog'
import { fittingFor, type FittingOffer } from '@/lib/services/fitting'
import { formatSlotDay, formatSlotTime } from '@/lib/services/shared'
import { getFreeSlots } from '@/lib/services/slots'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { sectionsForProduct } from '@/config/shop'
import { getCatalogueCounts, type StorefrontProduct } from './catalogue'

/** The fitting offer for a product, with the first free time after it can be here. Null when we do not fit it. */
export async function fittingForProduct(product: StorefrontProduct): Promise<{ offer: FittingOffer; nextSlot: string | null } | null> {
  const db = createSupabaseServiceClient()
  if (!db || product.productType === 'bicycle' || !product.inStock) return null
  const [kindOf, services, rules] = await Promise.all([fittingKinds(db), getWorkshopServices(), getDeliveryRules()])
  const offer = fittingFor(services ?? [], kindOf({ subtype: product.subcategory, fitting_type: product.fittingType }))
  if (!offer) return null
  const wait = product.supply === 'stock' ? 0 : product.leadTimeDays
  if (wait === null || !offer.single.maxMinutes) return { offer, nextSlot: null }
  const slots = await getFreeSlots(db, {
    channel: 'workshop', quote: { minutes: offer.single.maxMinutes, lines: [] }, from: addDays(wait === 0 ? 0 : wait + (rules?.supplierBufferDays ?? 1)),
  }).catch(() => [])
  return { offer, nextSlot: slots[0] ? `${formatSlotDay(slots[0])} at ${formatSlotTime(slots[0])}` : null }
}

/** Where the shop sells the parts each job fits. Only for parts that are really on sale. */
export async function getPartsLinks(): Promise<Record<string, string>> {
  const db = createSupabaseServiceClient()
  if (!db) return {}
  const [{ data: map }, counts] = await Promise.all([db.from('fitting_map').select('subtype, fits_product_type'), getCatalogueCounts()])
  const links: Record<string, string> = {}
  for (const row of map ?? []) {
    const sold = counts.find((count) => count.subtype === row.subtype && count.products > 0)
    const section = sold && sectionsForProduct(sold.product_type, sold.subtype).at(-1)
    if (section) links[row.fits_product_type] = section.path
  }
  return links
}
