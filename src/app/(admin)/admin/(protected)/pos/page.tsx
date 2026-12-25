import React from 'react'
import { requireAdminSession } from '@/lib/admin/auth'
import { isStripeTestModeConfigured } from '@/lib/payments/stripe-client'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { isVatRegistered } from '@/config/legal'
import { PosTerminalClient, type TillItem } from '@/components/admin/PosTerminalClient'

export const dynamic = 'force-dynamic'

/** Everything on sale. The database returns 1,000 rows at a time. */
async function onSaleVariants(db: NonNullable<ReturnType<typeof createSupabaseServiceClient>>) {
  const rows: any[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from('product_variants')
      .select('id, title, sku, barcode_gtin, price_gbp, products!inner(name, tax_class, status)')
      .eq('is_active', true)
      .eq('products.status', 'published')
      .order('id')
      .range(from, from + 999)
    if (error) throw new Error(`till: ${error.message}`)
    rows.push(...data)
    if (data.length < 1000) return rows
  }
}

export default async function AdminPosPage() {
  await requireAdminSession('orders:fulfil')
  const db = createSupabaseServiceClient()

  let variants: TillItem[] = []
  let readers: any[] = []

  if (db) {
    const [variantRows, taxRes, readerRes] = await Promise.all([
      onSaleVariants(db),
      db.from('tax_classes').select('code, rate').eq('is_active', true),
      db.from('stripe_terminal_readers').select('*').order('created_at', { ascending: false }),
    ])
    const rates = new Map((taxRes.data ?? []).map((t) => [t.code, Number(t.rate)]))
    variants = variantRows.map((v) => ({
      id: v.id, name: v.products.name, title: v.title, sku: v.sku, barcode: v.barcode_gtin,
      price: Number(v.price_gbp), taxRate: rates.get(v.products.tax_class) ?? null,
    }))
    readers = readerRes.data ?? []
  }

  return (
    <PosTerminalClient
      variants={variants}
      initialReaders={readers}
      showVat={isVatRegistered()}
      stripeConfigured={isStripeTestModeConfigured()}
    />
  )
}
