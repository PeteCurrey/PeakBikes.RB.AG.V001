import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import {
  ACTIVE_RETURN_STATUSES,
  computeReturnableQty,
  isOrderEligibleForReturn,
} from '@/lib/customer/services'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { ReturnsCentreClient } from '@/components/account/ReturnsCentreClient'

export const dynamic = 'force-dynamic'

export default async function CustomerReturnsPage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  let returns: any[] = []
  let eligibleOrders: any[] = []

  if (db) {
    const [retRes, ordRes] = await Promise.all([
      db
        .from('order_returns')
        .select(
          `
          id, order_id, return_number, status, reason, refund_amount_gbp, created_at,
          orders ( order_number ),
          order_refunds ( id, amount_gbp, status )
        `
        )
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(50),
      db
        .from('orders')
        .select(
          `
          id, order_number, status, payment_status, total_gbp, created_at,
          order_items ( id, product_name, variant_title, unit_price_gbp, qty_ordered, qty_returned, line_kind, cancelled_at )
        `
        )
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(30),
    ])

    returns = retRes.data ?? []

    // Compute pending return quantities per order_item_id across active returns
    const { data: activeReturnItems } = await db
      .from('order_returns')
      .select('status, order_return_items ( order_item_id, qty_returned )')
      .eq('customer_id', customer.id)

    const pendingMap = new Map<string, number>()
    for (const r of activeReturnItems ?? []) {
      if (ACTIVE_RETURN_STATUSES.has(String(r.status))) {
        for (const ri of (r.order_return_items as any[]) ?? []) {
          pendingMap.set(
            String(ri.order_item_id),
            (pendingMap.get(String(ri.order_item_id)) ?? 0) + Number(ri.qty_returned ?? 0)
          )
        }
      }
    }

    eligibleOrders = (ordRes.data ?? [])
      .map((o: any) => {
        const items = ((o.order_items as any[]) ?? []).filter((i) => i.line_kind === 'product' && !i.cancelled_at).map((i) => ({
          id: String(i.id),
          productName: String(i.product_name),
          variantTitle: String(i.variant_title),
          unitPriceGbp: Number(i.unit_price_gbp),
          qtyOrdered: Number(i.qty_ordered),
          qtyReturned: Number(i.qty_returned ?? 0),
          returnableQty: computeReturnableQty({
            qtyOrdered: Number(i.qty_ordered),
            qtyReturned: Number(i.qty_returned ?? 0),
            pendingReturnQty: pendingMap.get(String(i.id)) ?? 0,
          }),
        }))
        return {
          id: String(o.id),
          orderNumber: String(o.order_number),
          status: String(o.status),
          paymentStatus: String(o.payment_status),
          totalGbp: Number(o.total_gbp),
          createdAt: String(o.created_at),
          items,
        }
      })
      .filter((o) =>
        isOrderEligibleForReturn({
          status: o.status,
          paymentStatus: o.paymentStatus,
          items: o.items.map((i) => ({
            qtyOrdered: i.qtyOrdered,
            qtyReturned: i.qtyReturned,
            pendingReturnQty: i.qtyOrdered - i.qtyReturned - i.returnableQty,
          })),
        })
      )
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <p className="text-sm text-brand mb-1.5">My Ownership</p>
        <h1 className="text-2xl font-normal text-ink tracking-tight">Returns & Refunds</h1>
        <p className="text-sm text-body mt-1">
          Submit a return request for eligible items, upload supporting photos, and track inspection and refund status.
        </p>
      </div>

      <ReturnsCentreClient initialReturns={returns} eligibleOrders={eligibleOrders} />
    </div>
  )
}
