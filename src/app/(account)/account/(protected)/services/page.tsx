import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { isMobileServiceLive } from '@/config/facts'
import { CustomerServiceBookingsClient } from '@/components/account/CustomerServiceBookingsClient'

export const dynamic = 'force-dynamic'

export default async function AccountServicesPage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  let bookings: any[] = []
  if (db) {
    const { data } = await db
      .from('service_bookings')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(50)
    bookings = data ?? []
  }

  return <CustomerServiceBookingsClient initialBookings={bookings} mobileLive={isMobileServiceLive()} />
}
