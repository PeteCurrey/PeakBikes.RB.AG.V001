'use client'

import React, { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { ShoppingBag, Search, Truck, Printer, XCircle, CheckCircle2, AlertCircle, X } from 'lucide-react'

export function OrdersManager({
  initialOrders,
  canFulfil,
  canRefund,
  isDbReady,
}: {
  initialOrders: any[]
  canFulfil: boolean
  canRefund: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [activeOrder, setActiveOrder] = useState<any | null>(null)
  const [carrier, setCarrier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [fulfilQty, setFulfilQty] = useState<Record<string, number>>({})
  const [taking, setTaking] = useState<string[]>([])
  const [refund, setRefund] = useState<{ orderId: string; orderNumber: string; amount: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return initialOrders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (
        q &&
        !o.order_number?.toLowerCase().includes(q) &&
        !o.customer_email?.toLowerCase().includes(q) &&
        !o.customer_name?.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [initialOrders, query, statusFilter])

  const openOrderDetail = (order: any) => {
    const init: Record<string, number> = {}
    for (const item of order.order_items ?? []) {
      init[item.id] = item.cancelled_at || item.supply === 'supplier' ? 0 : Math.max(0, item.qty_ordered - item.qty_fulfilled)
    }
    setFulfilQty(init)
    setTaking([])
    setCarrier('')
    setTrackingNumber('')
    setActiveOrder(order)
  }

  const handleFulfil = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrder) return
    const items = Object.entries(fulfilQty)
      .filter(([, qty]) => qty > 0)
      .map(([orderItemId, qtyToFulfil]) => ({ orderItemId, qtyToFulfil }))

    if (items.length === 0) return

    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: activeOrder.id,
        carrier,
        trackingNumber,
        items,
      }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setActiveOrder(null)
      setFeedback({ ok: true, text: `Order updated to ${data.status}.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Fulfilment failed.' })
    }
  }

  const handleReadyToCollect = async (orderId: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ready_to_collect', orderId }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setActiveOrder(null)
      setFeedback({ ok: true, text: 'Marked ready to collect. The customer will be emailed.' })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Could not mark as ready.' })
    }
  }

  const handleCancel = async (order: any, itemIds: string[]) => {
    setBusy(true)
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cancel', orderId: order.id, itemIds }),
    }).catch(() => null)
    const data = (await res?.json().catch(() => null)) ?? {}
    setBusy(false)
    setActiveOrder(null)
    if (!res?.ok || !data.ok) {
      setFeedback({ ok: false, text: data.error || 'Could not cancel. Refresh the page to see where the order is.' })
      return
    }
    const notes = [
      itemIds.length > 0 ? 'Items taken off the order.' : 'Order cancelled.',
      data.bookingCancelled ? 'The workshop booking is cancelled too, and the customer has been emailed.' : '',
      data.alreadyOrdered?.length ? `Already ordered from the supplier: ${data.alreadyOrdered.join(', ')}.` : '',
      data.refundGbp > 0 ? 'Now refund the customer.' : '',
    ]
    setFeedback({ ok: true, text: notes.filter(Boolean).join(' ') })
    if (data.refundGbp > 0) setRefund({ orderId: order.id, orderNumber: order.order_number, amount: data.refundGbp })
    router.refresh()
  }

  const handleRefund = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!refund) return
    const amount = Number(new FormData(e.currentTarget).get('amount'))
    setBusy(true)
    const res = await fetch('/api/admin/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: refund.orderId, reason: 'Items cancelled before they were sent', refundAmountGbp: amount, items: [] }),
    }).catch(() => null)
    const data = (await res?.json().catch(() => null)) ?? {}
    setBusy(false)
    if (res?.ok && data.ok) {
      setRefund(null)
      setFeedback({ ok: true, text: data.refundRecord?.status === 'pending_provider' ? 'Refund sent, but not confirmed yet. Check it in Stripe before trying again.' : `£${amount.toFixed(2)} refunded.` })
      router.refresh()
    } else setFeedback({ ok: false, text: data.error || 'We could not confirm the refund. Check Stripe before trying again.' })
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
          <ShoppingBag size={18} />
        </div>
        <div>
          <h1 className="text-xl text-ink tracking-tight">Orders & Fulfilment</h1>
          <p className="text-xs text-muted">
            Search orders, process partial/full fulfilment, print packing slips, and manage cancellations
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded border text-xs flex items-center gap-2 ${
            feedback.ok
              ? 'bg-success/10 border-success/30 text-success'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {refund && (
        <form onSubmit={handleRefund} className="flex flex-wrap items-end gap-3 rounded border border-red-700 bg-white p-4">
          <p className="w-full text-base text-ink">Refund for order {refund.orderNumber}. This sends money back to the customer&apos;s card.</p>
          {canRefund ? (
            <>
              <div>
                <label htmlFor="refund-amount" className="field-label">Amount (£)</label>
                <input id="refund-amount" name="amount" type="number" min={0.01} step="0.01" required defaultValue={refund.amount.toFixed(2)} className="field w-36" />
              </div>
              <button type="submit" disabled={busy} className="btn btn-primary">{busy ? 'Sending…' : 'Refund the customer'}</button>
            </>
          ) : <p className="text-base text-body">You cannot make refunds. Ask someone who can to refund £{refund.amount.toFixed(2)}.</p>}
          <button type="button" onClick={() => setRefund(null)} className="btn btn-secondary">Not now</button>
        </form>
      )}

      <div className="p-3 rounded-lg bg-surface border border-line flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order #, customer name or email..."
            className="w-full pl-8 pr-3 py-1.5 rounded bg-page border border-line text-xs text-ink"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Statuses</option>
          <option value="pending_payment">Pending Payment</option>
          <option value="confirmed">Confirmed</option>
          <option value="partially_fulfilled">Partially Fulfilled</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase migration <code className="text-ink">202612210005_orders_payments_fulfilment_returns.sql</code>.
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5 text-xs text-muted">No orders match the current filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-4 py-2.5">Order #</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Payment</th>
                  <th className="px-4 py-2.5">Fulfilment</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((o) => {
                  const items = ((o.order_items as any[]) ?? []).filter((i) => !i.cancelled_at)
                  const ordered = items.reduce((s, i) => s + (i.qty_ordered ?? 0), 0)
                  const fulfilled = items.reduce((s, i) => s + (i.qty_fulfilled ?? 0), 0)
                  return (
                    <tr key={o.id} className="hover:bg-sunken/40">
                      <td className="px-4 py-2.5 font-mono text-ink">{o.order_number}</td>
                      <td className="px-4 py-2.5">
                        <div className="text-ink">{o.customer_name}</div>
                        <div className="text-muted">{o.customer_email}</div>
                      </td>
                      <td className="px-4 py-2.5 capitalize text-body">{o.payment_status}</td>
                      <td className="px-4 py-2.5 text-body">
                        {fulfilled} / {ordered} units
                        <div className="text-muted">{o.delivery_method === 'collection' ? 'Collect' : o.delivery_method === 'none' ? 'Workshop payment' : 'Deliver'}{items.some((i) => i.line_kind === 'fitting') ? ', with fitting' : ''}{items.some((i) => i.supply === 'supplier') ? ', waiting for supplier' : ''}</div>
                      </td>
                      <td className="px-4 py-2.5 text-right text-ink">
                        £{Number(o.total_gbp).toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 capitalize text-brand">{o.status}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => openOrderDetail(o)}
                          className="px-2.5 py-1 rounded bg-page border border-line text-body hover:text-ink"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail, Picking Slip & Fulfilment Modal */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-2xl bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h2 className="text-sm text-ink">Order {activeOrder.order_number}</h2>
                <p className="text-xs text-muted">
                  {activeOrder.customer_name} ({activeOrder.customer_email}) · Status: {activeOrder.status}
                </p>
                <p className="text-xs text-body">
                  {activeOrder.delivery_method === 'collection' ? 'Customer collects' : activeOrder.delivery_method === 'none' ? 'Payment for workshop work' : `Deliver to ${[activeOrder.shipping_address?.line1, activeOrder.shipping_address?.line2, activeOrder.shipping_address?.city, activeOrder.shipping_address?.postcode].filter(Boolean).join(', ')}`}
                </p>
                {(activeOrder.service_bookings ?? []).map((b: any) => (
                  <a key={b.id} href={`/admin/services/${b.id}`} className="text-xs font-medium text-ink underline">Workshop job {b.booking_reference}</a>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-page border border-line text-xs text-body"
                >
                  <Printer size={12} /> Print Picking Slip
                </button>
                <button onClick={() => setActiveOrder(null)} className="text-body">
                  <X size={15} />
                </button>
              </div>
            </div>

            <form onSubmit={handleFulfil} className="space-y-3 text-xs">
              <div className="space-y-2">
                {(activeOrder.order_items ?? []).map((item: any) => {
                  const remaining = item.cancelled_at ? 0 : Math.max(0, item.qty_ordered - item.qty_fulfilled)
                  const open = canFulfil && ['confirmed', 'partially_fulfilled'].includes(activeOrder.status)
                  return (
                    <div key={item.id} className="flex items-center justify-between p-2.5 rounded bg-page border border-line">
                      <div>
                        <div className="text-ink">{item.product_name} ({item.variant_title})</div>
                        <div className="font-mono text-muted">
                          {item.sku} · Ordered {item.qty_ordered} · Fulfilled {item.qty_fulfilled}
                        </div>
                        {item.cancelled_at && <div className="text-red-700">Cancelled</div>}
                        {!item.cancelled_at && item.supply === 'supplier' && <div className="text-amber-800">On order from the supplier. Book the delivery in before you send it.</div>}
                        {open && remaining > 0 && item.qty_fulfilled === 0 && (
                          <label className="mt-1 flex items-center gap-2 text-body">
                            <input type="checkbox" checked={taking.includes(item.id)} onChange={(e) => setTaking(e.target.checked ? [...taking, item.id] : taking.filter((id) => id !== item.id))} />
                            Take off the order
                          </label>
                        )}
                      </div>
                      {open && remaining > 0 && item.supply !== 'supplier' && (
                        <input
                          aria-label={`Quantity of ${item.product_name} to send`}
                          type="number"
                          min={0}
                          max={remaining}
                          value={fulfilQty[item.id] ?? 0}
                          onChange={(e) =>
                            setFulfilQty((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                          }
                          className="w-20 px-2 py-1 rounded bg-surface border border-line text-ink"
                        />
                      )}
                    </div>
                  )
                })}
              </div>

              {canFulfil && activeOrder.delivery_method === 'delivery' && ['confirmed', 'partially_fulfilled'].includes(activeOrder.status) && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <input
                    type="text"
                    placeholder="Carrier (e.g. DPD)"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="px-3 py-2 rounded bg-page border border-line text-ink"
                  />
                  <input
                    type="text"
                    placeholder="Tracking Number"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="px-3 py-2 rounded bg-page border border-line text-ink"
                  />
                </div>
              )}

              <div className="flex justify-between items-center pt-3 border-t border-line">
                {canFulfil && ['pending_payment', 'confirmed', 'partially_fulfilled'].includes(activeOrder.status) ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCancel(activeOrder, taking)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-700"
                  >
                    <XCircle size={12} /> {taking.length > 0 ? `Take ${taking.length} off the order` : 'Cancel the whole order'}
                  </button>
                ) : (
                  <span />
                )}
                {canFulfil &&
                  !activeOrder.ready_to_collect_at &&
                  activeOrder.delivery_method !== 'none' &&
                  ['confirmed', 'partially_fulfilled'].includes(activeOrder.status) && (
                    <button
                      type="button"
                      onClick={() => handleReadyToCollect(activeOrder.id)}
                      className="px-3 py-1.5 rounded border border-line text-ink"
                    >
                      Ready to collect
                    </button>
                  )}
                {canFulfil && ['confirmed', 'partially_fulfilled'].includes(activeOrder.status) && (
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-brand text-white font-normal"
                  >
                    <Truck size={13} /> {activeOrder.ready_to_collect_at || activeOrder.delivery_method !== 'delivery' ? 'Mark as collected' : 'Dispatch'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
