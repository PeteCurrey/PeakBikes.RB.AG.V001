import React from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, CheckCircle2, CreditCard, Package } from 'lucide-react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function CustomerReturnDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { customer } = await requireCustomerSession()
  const { id } = await params
  const db = createSupabaseServiceClient()
  if (!db) notFound()

  const { data: ret } = await db
    .from('order_returns')
    .select(
      `
      id, order_id, customer_id, return_number, status, reason, customer_notes,
      return_instructions, return_carrier, return_tracking_number,
      refund_amount_gbp, created_at, updated_at,
      orders ( id, order_number, customer_id, total_gbp ),
      order_return_items (
        id, qty_returned, disposition,
        order_items ( product_name, variant_title, sku, unit_price_gbp )
      ),
      order_return_events ( id, status, note, actor_type, created_at ),
      order_refunds ( id, amount_gbp, status, provider, provider_refund_id, confirmed_at, created_at )
    `
    )
    .eq('id', id)
    .maybeSingle()

  if (!ret) notFound()
  const ownerId = ret.customer_id ?? (ret.orders as any)?.customer_id ?? null
  if (ownerId !== customer.id) notFound()

  const refunds = (ret.order_refunds as any[]) ?? []
  const events = ((ret.order_return_events as any[]) ?? []).sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/account/returns" className="inline-flex items-center gap-1.5 text-sm text-body hover:text-ink mb-2">
            <ArrowLeft size={13} />
            <span>Back to Returns & Refunds</span>
          </Link>
          <h1 className="text-2xl font-normal text-ink tracking-tight">
            Return {ret.return_number}
          </h1>
          <p className="text-sm text-muted mt-1">
            Order {(ret.orders as any)?.order_number} · Original order total £{Number((ret.orders as any)?.total_gbp ?? 0).toFixed(2)}
          </p>
        </div>
        <span className="px-3 py-1 rounded-sm bg-surface border border-brand/40 text-sm text-brand self-start sm:self-auto">
          {String(ret.status).replace(/_/g, ' ')}
        </span>
      </div>

      {ret.return_instructions && (
        <div className="bg-surface border border-brand/40 rounded-sm p-5 space-y-1">
          <div className="text-sm text-brand">Return Instructions</div>
          <p className="text-sm text-ink whitespace-pre-wrap">{ret.return_instructions}</p>
          {ret.return_carrier && (
            <p className="text-sm text-body pt-1">
              Carrier: {ret.return_carrier} {ret.return_tracking_number ? `· Tracking: ${ret.return_tracking_number}` : ''}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface border border-line rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm text-ink pb-2 border-b border-line">
            <Package size={14} className="text-brand" />
            <h2>Returned Items</h2>
          </div>
          <div className="divide-y divide-line">
            {((ret.order_return_items as any[]) ?? []).map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <div className="text-sm text-ink">{item.order_items?.product_name}</div>
                  <div className="text-muted">{item.order_items?.variant_title} · Qty {item.qty_returned}</div>
                </div>
                <div className="text-right">
                  <div className="text-ink">
                    £{(Number(item.order_items?.unit_price_gbp ?? 0) * Number(item.qty_returned)).toFixed(2)}
                  </div>
                  <div className="text-sm text-body">
                    {String(item.disposition).replace(/_/g, ' ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {ret.customer_notes && (
            <div className="pt-3 border-t border-line text-sm text-body">
              <span className="text-muted">Your Notes: </span>
              {ret.customer_notes}
            </div>
          )}
        </section>

        <section className="bg-surface border border-line rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm text-ink pb-2 border-b border-line">
            <CreditCard size={14} className="text-brand" />
            <h2>Refund Status</h2>
          </div>
          {refunds.length === 0 ? (
            <p className="text-sm text-body">
              No refund has been authorised yet. Refunds are issued by our team once returned items pass inspection.
            </p>
          ) : (
            <div className="space-y-3">
              {refunds.map((rf) => (
                <div key={rf.id} className="p-3.5 rounded-sm bg-page border border-line text-sm space-y-1">
                  <div className="flex justify-between text-sm text-ink">
                    <span>Refund Amount</span>
                    <span>£{Number(rf.amount_gbp).toFixed(2)}</span>
                  </div>
                  <div className="text-body">
                    Status: <span className="text-success">{String(rf.status).replace(/_/g, ' ')}</span> · Method: {rf.provider}
                  </div>
                  {rf.provider_refund_id && (
                    <div className="text-muted">Reference: {rf.provider_refund_id}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-line space-y-2">
            <div className="text-sm text-body">Timeline</div>
            {events.map((ev) => (
              <div key={ev.id} className="flex items-start gap-2 text-sm">
                <CheckCircle2 size={13} className="text-brand shrink-0 mt-0.5" />
                <div>
                  <span className="text-ink">{String(ev.status).replace(/_/g, ' ')}</span>
                  {ev.note ? <span className="text-body"> — {ev.note}</span> : null}
                  <div className="text-sm text-muted">
                    {new Date(ev.created_at).toLocaleString('en-GB')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
