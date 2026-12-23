import { revalidatePath } from 'next/cache'

/**
 * Public pages are kept ready-made, so a change to anything they show must clear them.
 * Every database client runs its requests through `refreshingFetch`, which spots those changes:
 * no route has to remember to do it.
 */
const SHOWN_TABLES = /^(products|product_(variants|media|relations|reviews|documents)|inventory_levels|suppliers|supplier_products|categories|brands|brand_(featured_products|relations)|cms_pages|seo_metadata|storefront_\w+|store_settings|shop_settings|shipping_(zones|methods)|service_(catalog|categories|bookings)|fitting_map|workshop_\w+|mobile_service_areas)$/
const CHANGING_FUNCTIONS = new Set([
  'adjust_inventory_stock', 'answer_job_lines', 'cancel_order_items', 'cancel_unpaid_order', 'confirm_order_payment', 'create_checkout_order',
  'create_workshop_booking', 'import_products', 'import_supplier_stock', 'process_scheduled_cms_publications', 'release_expired_order_reservations',
  'release_variant_stock', 'reserve_order_stock', 'take_job_part_stock', 'take_workshop_slot',
])

/** True when a database request changes something that customers can see. */
export function changesStorefront(method: string, url: string): boolean {
  if (method === 'GET' || method === 'HEAD') return false
  const [, kind, name] = /\/rest\/v1\/(rpc\/)?(\w+)/.exec(url) ?? []
  if (!name) return false
  return kind ? CHANGING_FUNCTIONS.has(name) : SHOWN_TABLES.test(name)
}

const memory = new Map<string, { until: number; value: Promise<unknown> }>()

/**
 * Keeps an answer for a minute on this server. For pages that depend on the address bar and so
 * cannot be stored whole. An answer that says "unavailable" is not kept.
 */
export function remember<T>(key: string, load: () => Promise<T>, good: (value: T) => boolean = (value) => value !== null): Promise<T> {
  const now = Date.now()
  const known = memory.get(key)
  if (known && known.until > now) return known.value as Promise<T>
  if (memory.size > 300) memory.clear()
  const entry = { until: now + 60_000, value: load() }
  memory.set(key, entry)
  const drop = () => { if (memory.get(key) === entry) memory.delete(key) }
  entry.value.then((value) => { if (!good(value)) drop() }, drop)
  return entry.value
}

/** Rebuilds every public page the next time someone asks for it. */
export function refreshStorefront() {
  memory.clear()
  try {
    revalidatePath('/', 'layout')
  } catch {
    // Not inside a request that may refresh pages. They renew themselves within a minute.
  }
}

export const refreshingFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init)
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  if (response.ok && changesStorefront(method, input instanceof Request ? input.url : String(input))) refreshStorefront()
  return response
}
