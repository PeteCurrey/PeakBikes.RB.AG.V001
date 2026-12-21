import React from 'react'
import { requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { BikeOwnershipManager } from '@/components/admin/BikeOwnershipManager'

export const dynamic = 'force-dynamic'

export default async function AdminBikesPage() {
  await requireAdminSession('customers:read')
  const db = createSupabaseServiceClient()

  let bikes: any[] = []
  if (db) {
    const { data } = await db
      .from('customer_bikes')
      .select(
        `
        *,
        customers ( id, email, first_name, last_name ),
        orders ( id, order_number )
      `
      )
      .order('created_at', { ascending: false })
      .limit(100)
    bikes = data ?? []
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent">Customers &amp; Ownership</p>
        <h1 className="font-display text-2xl text-av-ivory mt-1">Bike Ownership Registry</h1>
        <p className="text-xs text-av-mist mt-1">
          Verify customer bike registrations, inspect serial numbers, and manage warranty &amp; service records.
        </p>
      </div>
      <BikeOwnershipManager initialBikes={bikes} />
    </div>
  )
}
