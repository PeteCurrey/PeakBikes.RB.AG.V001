import React from 'react'
import { requireAdminSession } from '@/lib/admin/auth'
import { isStripeTestModeConfigured } from '@/lib/payments/stripe-client'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { PosTerminalClient } from '@/components/admin/PosTerminalClient'

export const dynamic = 'force-dynamic'

export default async function AdminPosPage() {
  await requireAdminSession('orders:fulfil')
  const db = createSupabaseServiceClient()

  let variants: any[] = []
  let readers: any[] = []

  if (db) {
    const [varRes, readerRes] = await Promise.all([
      db
        .from('product_variants')
        .select('id, title, sku, price_gbp, products(name)')
        .eq('is_active', true)
        .limit(100),
      db.from('stripe_terminal_readers').select('*').order('created_at', { ascending: false }),
    ])
    variants = varRes.data ?? []
    readers = readerRes.data ?? []
  }

  return (
    <PosTerminalClient
      variants={variants}
      initialReaders={readers}
      stripeConfigured={isStripeTestModeConfigured()}
    />
  )
}
