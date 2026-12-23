import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { AddressBookManager } from '@/components/account/AddressBookManager'

export const dynamic = 'force-dynamic'

export default async function CustomerAddressesPage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  let addresses: any[] = []
  if (db) {
    const { data } = await db
      .from('customer_addresses')
      .select('*')
      .eq('customer_id', customer.id)
      .order('is_default_shipping', { ascending: false })
      .order('created_at', { ascending: false })
    addresses = data ?? []
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <p className="text-sm text-brand mb-1.5">Account Management</p>
        <h1 className="text-2xl font-normal text-ink tracking-tight">Address Book</h1>
        <p className="text-sm text-body mt-1">
          Manage your UK delivery and billing addresses.
        </p>
      </div>

      <AddressBookManager initialAddresses={addresses} />
    </div>
  )
}
