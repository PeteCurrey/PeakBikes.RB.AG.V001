import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { DocumentsCentreClient } from '@/components/account/DocumentsCentreClient'

export const dynamic = 'force-dynamic'

export default async function CustomerDocumentsPage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  let documents: any[] = []
  let productDocuments: any[] = []

  if (db) {
    const { data: orderDocs } = await db
      .from('order_documents')
      .select(
        `
        id, order_id, return_id, doc_type, title, file_name, mime_type,
        file_size_bytes, created_at, orders(order_number), order_returns(return_number)
      `
      )
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(100)

    documents = orderDocs ?? []

    const { data: purchased } = await db
      .from('order_items')
      .select('product_id, orders!inner(customer_id)')
      .eq('orders.customer_id', customer.id)
      .not('product_id', 'is', null)

    const productIds = Array.from(new Set((purchased ?? []).map((p: any) => String(p.product_id))))
    if (productIds.length > 0) {
      const { data: pDocs } = await db
        .from('product_documents')
        .select('id, product_id, title, doc_type, url, file_size_bytes, created_at, products(name)')
        .in('product_id', productIds)
        .limit(50)
      productDocuments = pDocs ?? []
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-pb-border pb-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent mb-1.5">My Ownership</p>
        <h1 className="text-2xl font-light text-av-ivory tracking-tight">Documents Centre</h1>
        <p className="text-sm text-av-mist mt-1">
          Access your private invoices, payment receipts, return documentation, and product manuals.
        </p>
      </div>

      <DocumentsCentreClient
        initialDocuments={documents}
        initialProductDocuments={productDocuments}
      />
    </div>
  )
}
