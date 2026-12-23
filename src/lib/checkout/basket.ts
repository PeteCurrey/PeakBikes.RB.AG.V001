import type { SupabaseClient } from '@supabase/supabase-js'
import { WORKSHOP_ADDRESS } from '@/config/facts'
import { getWorkshopServices } from '@/lib/services/catalog'
import { fittingFor, fittingJobs, fittingLimit, type FittingOffer } from '@/lib/services/fitting'
import { generateBookingReference, londonDate, type Quote, type WorkshopService } from '@/lib/services/shared'
import { getFreeSlots, getWorkshopSettings } from '@/lib/services/slots'
import { jobLines, prepareWork } from '@/lib/services/work'
import { quoteDelivery, zoneFor, type DeliveryQuote, type DeliveryRules } from './delivery'
import { getDeliveryRules } from './rules'

export interface BasketItem { variantId: string; qty: number; fit?: boolean }
export type DeliveryMethod = 'delivery' | 'collection'
export interface BasketRequest { items: BasketItem[]; method: DeliveryMethod; postcode?: string | null; packageSlug?: string | null }

export interface BasketLine {
  variantId: string
  name: string
  title: string
  qty: number
  unitPriceGbp: number
  /** Null when we cannot supply this many. */
  supply: 'stock' | 'supplier' | null
  supplierProductId: string | null
  leadTimeDays: number | null
  most: number
  shippingClass: string
  isBike: boolean
  offer: FittingOffer | null
  fit: boolean
}
/** Time in the workshop: to fit parts, to hand over a new bike, or both. */
export interface Visit {
  title: string
  minutes: number
  /** First day everything should be here. Null when a supplier has not said how long it takes. */
  from: string | null
  work: Quote | null
  services: WorkshopService[]
  handovers: string[]
}
export interface Basket {
  lines: BasketLine[]
  goodsGbp: number
  method: DeliveryMethod
  rules: DeliveryRules
  delivery: DeliveryQuote
  visit: Visit | null
  variants: Map<string, any>
}
export class BasketError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message) }
}

const VARIANT = `id, product_id, sku, title, price_gbp, cost_price_gbp, shipping_class, is_active,
  products ( id, name, status, in_stock, tax_class, category_id, brand_id, product_type, subtype, fitting_type )`

/** Which fitting job suits a product: chosen in admin, or worked out from its kind. */
export async function fittingKinds(db: SupabaseClient): Promise<(product: { subtype: string | null; fitting_type: string | null }) => string | null> {
  const { data } = await db.from('fitting_map').select('subtype, fits_product_type')
  const map = new Map((data ?? []).map((row) => [row.subtype, row.fits_product_type]))
  return (product) => (product.fitting_type === 'none' ? null : product.fitting_type ?? map.get(product.subtype ?? '') ?? null)
}

export const addDays = (days: number, from = londonDate()) => {
  const date = new Date(`${from}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Prices a basket, checks stock, and works out delivery and any workshop visit. The browser's own sums are never used. */
export async function readBasket(db: SupabaseClient, request: BasketRequest): Promise<Basket> {
  const wanted = new Map<string, { qty: number; fit: boolean }>()
  for (const item of request.items) {
    const now = wanted.get(item.variantId)
    wanted.set(item.variantId, { qty: (now?.qty ?? 0) + item.qty, fit: Boolean(now?.fit || item.fit) })
  }
  const ids = [...wanted.keys()].sort()
  const anyFit = [...wanted.values()].some((item) => item.fit)
  const [variantRes, supplyRes, kindOf, services, rules] = await Promise.all([
    db.from('product_variants').select(VARIANT).in('id', ids),
    db.rpc('variant_supply', { p_variant_ids: ids }),
    fittingKinds(db),
    getWorkshopServices(),
    getDeliveryRules(),
  ])
  if (variantRes.error || supplyRes.error || !rules) throw new BasketError(503, 'unavailable', 'The shop is not available at the moment. Please try again shortly.')
  if (anyFit && !services) throw new BasketError(503, 'unavailable', 'Fitting is not available at the moment. Take it off, or try again shortly.')
  const variants = new Map((variantRes.data ?? []).map((row: any) => [row.id, row]))
  const supply = new Map(((supplyRes.data ?? []) as any[]).map((row) => [row.variant_id, row]))

  const lines: BasketLine[] = []
  for (const id of ids) {
    const row: any = variants.get(id)
    if (!row || !row.is_active || row.products?.status !== 'published') {
      throw new BasketError(400, 'not_for_sale', `${row?.products?.name ?? 'An item in your basket'} is no longer on sale. Please remove it.`)
    }
    const { qty, fit } = wanted.get(id)!
    const stock = supply.get(id)
    const onSale = row.products.in_stock !== false
    const own = onSale ? Number(stock?.own_stock ?? 0) : 0
    const orderable = onSale ? Number(stock?.orderable ?? 0) : 0
    let from: BasketLine['supply'] = own >= qty ? 'stock' : orderable >= qty ? 'supplier' : null
    let supplierProductId: string | null = null
    let leadTimeDays: number | null = 0
    if (from === 'supplier') {
      const { data } = await db.rpc('pick_supplier_product', { p_variant_id: id, p_qty: qty })
      const pick = (Array.isArray(data) ? data[0] : data) as any
      if (pick) ({ supplier_product_id: supplierProductId, lead_time_days: leadTimeDays } = pick)
      else from = null
    }
    const offer = services && row.products.product_type !== 'bicycle' ? fittingFor(services, kindOf(row.products)) : null
    if (fit && !offer) throw new BasketError(400, 'no_fitting', `We do not offer fitting for ${row.products.name} online.`)
    lines.push({
      variantId: id, name: row.products.name, title: row.title, qty, unitPriceGbp: Number(row.price_gbp),
      supply: from, supplierProductId, leadTimeDays, most: Math.max(own, orderable),
      shippingClass: row.shipping_class || 'standard', isBike: row.products.product_type === 'bicycle', offer, fit,
    })
  }
  const goodsGbp = Math.round(lines.reduce((sum, line) => sum + line.unitPriceGbp * line.qty, 0) * 100) / 100
  // Parts we are fitting stay here, so the whole order is collected with the bike
  const method: DeliveryMethod = anyFit ? 'collection' : request.method
  if (method === 'collection' && !anyFit && !rules.collectionEnabled) throw new BasketError(400, 'no_collection', 'Collection is not available at the moment. Please choose delivery.')

  const delivery = quoteDelivery(rules, zoneFor(rules.zones, request.postcode ?? ''), lines.map((line) => ({
    shippingClass: line.shippingClass, qty: line.qty, lineTotalGbp: line.unitPriceGbp * line.qty, leadTimeDays: line.leadTimeDays,
  })), goodsGbp)

  return {
    lines, goodsGbp, method, rules, delivery, variants,
    visit: await planVisit(db, lines, method, rules, services ?? [], request.packageSlug ?? null),
  }
}

async function planVisit(
  db: SupabaseClient, lines: BasketLine[], method: DeliveryMethod, rules: DeliveryRules, services: WorkshopService[], packageSlug: string | null
): Promise<Visit | null> {
  const fitted = lines.filter((line) => line.fit)
  const bikes = method === 'collection' && rules.handoverMinutes > 0 ? lines.filter((line) => line.isBike) : []
  if (fitted.length === 0 && bikes.length === 0) return null

  let work: Quote | null = null
  if (fitted.length > 0) {
    const jobs = fittingJobs(fitted.map((line) => ({ offer: line.offer!, qty: line.qty }))).map((job) => job.slug)
    const prepared = await prepareWork(db, { channel: 'workshop', services: packageSlug ? [packageSlug, ...jobs] : jobs, boughtPartFor: jobs })
    if ('error' in prepared) throw new BasketError(prepared.status, 'fitting', prepared.error)
    if (prepared.quote.needsAssessment || !prepared.bookable) throw new BasketError(400, 'fitting', 'That service cannot be booked with a part online. Please book it separately.')
    work = prepared.quote
  }
  const waits = [...fitted, ...bikes].map((line) => line.leadTimeDays)
  const longest = waits.includes(null) ? null : Math.max(...(waits as number[]))
  const count = bikes.reduce((sum, line) => sum + line.qty, 0)
  const handovers = bikes.map((line) => `Set up and collect: ${line.name}`)
  return {
    title: [work?.title, ...handovers].filter(Boolean).join(' + ').slice(0, 200),
    minutes: (work?.minutes ?? 0) + count * rules.handoverMinutes,
    from: longest === null ? null : longest === 0 ? londonDate() : addDays(longest + rules.supplierBufferDays),
    work, services, handovers,
  }
}

/** Free times for the visit. Empty when staff have to agree a time, such as when a supplier gives no date. */
export async function visitSlots(db: SupabaseClient, visit: Visit): Promise<string[]> {
  if (!visit.from) return []
  const { horizonDays } = await getWorkshopSettings(db)
  return getFreeSlots(db, { channel: 'workshop', quote: { minutes: visit.minutes, lines: visit.work?.lines ?? [] }, from: visit.from, days: horizonDays })
}

export interface VisitDetails { startsAt: string | null; bikeType: string; bikeName: string | null; bikeId: string | null; notes: string | null }
/** The booking saved with the order. It is paid for with the order, so nothing is owed later. */
export function visitBooking(visit: Visit, details: VisitDetails, customer: { name: string; email: string; phone: string }) {
  const labour = visit.work ? jobLines(visit.work, visit.services) : []
  return {
    booking: {
      booking_reference: generateBookingReference(), channel: 'workshop',
      customer_name: customer.name, customer_email: customer.email, customer_phone: customer.phone,
      bike_id: details.bikeId, bike_type: details.bikeType, bike_manufacturer: details.bikeName,
      service_catalog_id: visit.work?.lines[0]?.serviceId ?? null, selected_service_title: visit.title,
      issue_description: details.notes ?? '', photo_paths: [],
      requested_date: details.startsAt ? londonDate(new Date(details.startsAt)) : visit.from ?? londonDate(), requested_window: 'Any time',
      travel_surcharge_gbp: 0, quoted_labour_gbp: visit.work?.labourGbp ?? 0, work_minutes: visit.minutes,
    },
    lines: [...labour, ...visit.handovers.map((text) => ({ line_type: 'labour', description: text, unit_price_gbp: 0, list_price_gbp: 0, price_note: 'Free with your new bike' }))],
  }
}

export const COLLECTION_NAME = `Collect from our ${WORKSHOP_ADDRESS.city} workshop`
