import { isWorkshopBookingOpen } from '@/config/facts'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { getWorkshopServices } from '@/lib/services/catalog'
import { getFreeSlots, getOpeningHours } from '@/lib/services/slots'
import { prepareWork } from '@/lib/services/work'
import { getProductBySlug, searchCatalogue } from '@/lib/storefront/catalogue'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import type { AccountSummary, ShopData } from './shop-data'

async function account(): Promise<AccountSummary | null> {
  const session = await getCustomerSessionContext().catch(() => null)
  const db = createSupabaseServiceClient()
  if (!db || session?.status !== 'authenticated' || !session.customer) return null
  const id = session.customer.id
  const [orders, jobs, bikes] = await Promise.all([
    db.from('orders').select('order_number, status, payment_status, total_gbp, created_at, order_fulfilments ( tracking_url )')
      .eq('customer_id', id).order('created_at', { ascending: false }).limit(5),
    db.from('service_bookings').select('booking_reference, selected_service_title, status, starts_at, access_token')
      .eq('customer_id', id).order('created_at', { ascending: false }).limit(5),
    db.from('customer_bikes').select('manufacturer, model, bike_category').eq('customer_id', id).limit(5),
  ])
  if (orders.error || jobs.error || bikes.error) return null
  return {
    firstName: session.customer.firstName,
    orders: (orders.data ?? []).map((o: any) => ({
      number: o.order_number, placed: String(o.created_at).slice(0, 10), status: o.status, payment: o.payment_status,
      total: Number(o.total_gbp), tracking: o.order_fulfilments?.[0]?.tracking_url ?? null,
    })),
    jobs: (jobs.data ?? []).map((j: any) => ({
      reference: j.booking_reference, title: j.selected_service_title, status: j.status, startsAt: j.starts_at,
      link: `/workshop/job/${j.access_token}`,
    })),
    bikes: (bikes.data ?? []).map((b: any) => ({ name: `${b.manufacturer} ${b.model}`, type: b.bike_category })),
  }
}

export const serverShopData: ShopData = {
  async searchProducts({ q, maxPrice }) {
    const found = await searchCatalogue({ q, max: maxPrice, limit: 6 })
    return found.available ? found.products : null
  },
  product: (slug) => getProductBySlug(slug).catch(() => null),
  services: getWorkshopServices,
  bookingOpen: isWorkshopBookingOpen,
  openingHours: getOpeningHours,
  async freeSlots(slugs) {
    const db = createSupabaseServiceClient()
    if (!db || !isWorkshopBookingOpen()) return []
    const work = await prepareWork(db, { channel: 'workshop', services: slugs })
    if ('error' in work) return []
    return getFreeSlots(db, { channel: 'workshop', quote: work.quote }).then((slots) => slots.slice(0, 6)).catch(() => [])
  },
  account,
}
