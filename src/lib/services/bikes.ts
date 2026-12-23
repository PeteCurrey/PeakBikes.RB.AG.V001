import type { SupabaseClient } from '@supabase/supabase-js'
import type { SavedBike } from '@/components/services/BookingForm'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { SERVICE_BIKE_TYPES } from './shared'

/** The signed-in customer's details and saved bikes, to fill in forms. Null for a guest. */
export async function getFormCustomer(db: SupabaseClient) {
  const session = await getCustomerSessionContext()
  const customer = session.status === 'authenticated' ? session.customer : null
  if (!customer) return { customer: null, savedBikes: [] as SavedBike[] }
  const { data } = await db.from('customer_bikes').select('id, manufacturer, model, bike_category').eq('customer_id', customer.id)
    .order('is_primary', { ascending: false }).order('created_at', { ascending: false })
  const savedBikes: SavedBike[] = (data ?? []).map((bike: any) => ({
    id: bike.id, name: `${bike.manufacturer} ${bike.model}`,
    bikeType: SERVICE_BIKE_TYPES.some((type) => type.value === bike.bike_category) ? bike.bike_category : 'mtb',
  }))
  return {
    customer: { name: [customer.firstName, customer.lastName].filter(Boolean).join(' '), email: customer.email, phone: customer.phone ?? '' },
    savedBikes,
  }
}
export type FormCustomer = Awaited<ReturnType<typeof getFormCustomer>>
