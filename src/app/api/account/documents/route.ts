import { NextResponse } from 'next/server'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category')?.trim() || ''
    const q = searchParams.get('q')?.trim().toLowerCase() || ''

    let query = db
      .from('order_documents')
      .select(
        `
        id, order_id, return_id, doc_type, title, file_name, mime_type,
        file_size_bytes, created_at,
        orders ( order_number ),
        order_returns ( return_number )
      `
      )
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(100)

    if (category) {
      query = query.eq('doc_type', category)
    }

    const { data: orderDocs, error } = await query
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    // Also include public product manuals/warranty PDFs for products this customer purchased
    const { data: purchasedProducts } = await db
      .from('order_items')
      .select('product_id, orders!inner(customer_id)')
      .eq('orders.customer_id', customer.id)
      .not('product_id', 'is', null)

    const productIds = Array.from(
      new Set((purchasedProducts ?? []).map((p: any) => String(p.product_id)))
    )

    let productDocs: any[] = []
    if (productIds.length > 0 && (!category || category === 'warranty_certificate' || category === 'other')) {
      const { data: pDocs } = await db
        .from('product_documents')
        .select('id, product_id, title, doc_type, url, file_size_bytes, created_at, products(name)')
        .in('product_id', productIds)
        .limit(50)
      productDocs = pDocs ?? []
    }

    const filteredOrderDocs = (orderDocs ?? []).filter((d: any) => {
      if (!q) return true
      const haystack = [
        d.title,
        d.file_name,
        d.doc_type,
        d.orders?.order_number,
        d.order_returns?.return_number,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })

    const filteredProductDocs = productDocs.filter((d: any) => {
      if (!q) return true
      return [d.title, d.doc_type, d.products?.name].filter(Boolean).join(' ').toLowerCase().includes(q)
    })

    return NextResponse.json(
      {
        ok: true,
        documents: filteredOrderDocs,
        productDocuments: filteredProductDocs,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: err.message, code: err.code },
        { status: err.httpStatus }
      )
    }
    return NextResponse.json({ ok: false, error: 'Failed to load documents.' }, { status: 500 })
  }
}
