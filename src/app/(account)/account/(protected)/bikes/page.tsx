import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { BikesHubClient } from '@/components/account/BikesHubClient'

export const dynamic = 'force-dynamic'

export default async function AccountBikesPage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  let bikes: any[] = []
  let eligibleOrders: any[] = []

  if (db) {
    const [bikesRes, ordersRes] = await Promise.all([
      db
        .from('customer_bikes')
        .select(
          `
          id, ownership_reference, manufacturer, model, model_year, bike_category,
          frame_size, colour, frame_serial_number, purchase_source, verification_status,
          warranty_status, is_primary, image_url, registration_date
        `
        )
        .eq('customer_id', customer.id)
        .order('is_primary', { ascending: false })
        .order('created_at', { ascending: false }),
      db
        .from('orders')
        .select(
          `
          id, order_number, created_at, status,
          order_items (
            id, product_id, product_name, variant_title,
            products ( name, image_url, brands!products_brand_id_fkey ( name ) )
          )
        `
        )
        .eq('customer_id', customer.id)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: false })
        .limit(30),
    ])

    bikes = bikesRes.data ?? []
    eligibleOrders = ordersRes.data ?? []
  }

  return <BikesHubClient initialBikes={bikes} eligibleOrders={eligibleOrders} />
}
