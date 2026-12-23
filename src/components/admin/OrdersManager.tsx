'use client'

import React, { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { ShoppingBag, Search, Truck, Printer, XCircle, CheckCircle2, AlertCircle, X } from 'lucide-react'

export function OrdersManager({
  initialOrders,
  canFulfil,
  isDbReady,
}: {
  initialOrders: any[]
  canFulfil: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [activeOrder, setActiveOrder] = useState<any | null>(null)
  const [carrier, setCarrier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [fulfilQty, setFulfilQty] = useState<Record<string, number>>({})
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
      init[item.id] = Math.max(0, item.qty_ordered - item.qty_fulfilled)
    }
    setFulfilQty(init)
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

  const handleCancelOrder = async (orderId: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cancel', orderId }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setActiveOrder(null)
      setFeedback({ ok: true, text: 'Order cancelled and reserved stock released.' })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Cancellation failed.' })
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <ShoppingBag size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Orders & Fulfilment</h1>
          <p className="text-xs text-av-graphite">
            Search orders, process partial/full fulfilment, print packing slips, and manage cancellations
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded border text-xs flex items-center gap-2 ${
            feedback.ok
              ? 'bg-pb-success/10 border-pb-success/30 text-pb-success'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="p-3 rounded-lg bg-av-panel border border-pb-border flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-av-graphite" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order #, customer name or email..."
            className="w-full pl-8 pr-3 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-mist"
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

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210005_orders_payments_fulfilment_returns.sql</code>.
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No orders match the current filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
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
              <tbody className="divide-y divide-pb-border/60">
                {filtered.map((o) => {
                  const items = (o.order_items as any[]) ?? []
                  const ordered = items.reduce((s, i) => s + (i.qty_ordered ?? 0), 0)
                  const fulfilled = items.reduce((s, i) => s + (i.qty_fulfilled ?? 0), 0)
                  return (
                    <tr key={o.id} className="hover:bg-av-raised/40">
                      <td className="px-4 py-2.5 font-mono text-av-ivory">{o.order_number}</td>
                      <td className="px-4 py-2.5">
                        <div className="text-av-ivory">{o.customer_name}</div>
                        <div className="text-av-graphite">{o.customer_email}</div>
                      </td>
                      <td className="px-4 py-2.5 capitalize text-av-mist">{o.payment_status}</td>
                      <td className="px-4 py-2.5 text-av-mist">
                        {fulfilled} / {ordered} units
                      </td>
                      <td className="px-4 py-2.5 text-right text-av-ivory">
                        £{Number(o.total_gbp).toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 capitalize text-av-accent">{o.status}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => openOrderDetail(o)}
                          className="px-2.5 py-1 rounded bg-av-canvas border border-pb-border text-av-mist hover:text-av-ivory"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-av-abyss/80 px-4">
          <div className="w-full max-w-2xl bg-av-panel border border-pb-border rounded-lg p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-pb-border pb-3">
              <div>
                <h2 className="text-sm text-av-ivory">Order {activeOrder.order_number}</h2>
                <p className="text-xs text-av-graphite">
                  {activeOrder.customer_name} ({activeOrder.customer_email}) · Status: {activeOrder.status}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-av-canvas border border-pb-border text-xs text-av-mist"
                >
                  <Printer size={12} /> Print Picking Slip
                </button>
                <button onClick={() => setActiveOrder(null)} className="text-av-mist">
                  <X size={15} />
                </button>
              </div>
            </div>

            <form onSubmit={handleFulfil} className="space-y-3 text-xs">
              <div className="space-y-2">
                {(activeOrder.order_items ?? []).map((item: any) => {
                  const remaining = Math.max(0, item.qty_ordered - item.qty_fulfilled)
                  return (
                    <div key={item.id} className="flex items-center justify-between p-2.5 rounded bg-av-canvas border border-pb-border">
                      <div>
                        <div className="text-av-ivory">{item.product_name} ({item.variant_title})</div>
                        <div className="font-mono text-av-graphite">
                          {item.sku} · Ordered {item.qty_ordered} · Fulfilled {item.qty_fulfilled}
                        </div>
                      </div>
                      {canFulfil && remaining > 0 && ['confirmed', 'partially_fulfilled'].includes(activeOrder.status) && (
                        <input
                          type="number"
                          min={0}
                          max={remaining}
                          value={fulfilQty[item.id] ?? 0}
                          onChange={(e) =>
                            setFulfilQty((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                          }
                          className="w-20 px-2 py-1 rounded bg-av-panel border border-pb-border text-av-ivory"
                        />
                      )}
                    </div>
                  )
                })}
              </div>

              {canFulfil && ['confirmed', 'partially_fulfilled'].includes(activeOrder.status) && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <input
                    type="text"
                    placeholder="Carrier (e.g. DPD)"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                  />
                  <input
                    type="text"
                    placeholder="Tracking Number"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                  />
                </div>
              )}

              <div className="flex justify-between items-center pt-3 border-t border-pb-border">
                {canFulfil && activeOrder.status !== 'fulfilled' && activeOrder.status !== 'cancelled' ? (
                  <button
                    type="button"
                    onClick={() => handleCancelOrder(activeOrder.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300"
                  >
                    <XCircle size={12} /> Cancel Order & Release Stock
                  </button>
                ) : (
                  <span />
                )}
                {canFulfil &&
                  !activeOrder.ready_to_collect_at &&
                  ['confirmed', 'partially_fulfilled'].includes(activeOrder.status) && (
                    <button
                      type="button"
                      onClick={() => handleReadyToCollect(activeOrder.id)}
                      className="px-3 py-1.5 rounded border border-pb-border text-av-ivory"
                    >
                      Ready to collect
                    </button>
                  )}
                {canFulfil && ['confirmed', 'partially_fulfilled'].includes(activeOrder.status) && (
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-av-accent text-av-abyss font-normal"
                  >
                    <Truck size={13} /> {activeOrder.ready_to_collect_at ? 'Mark as collected' : 'Dispatch'}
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
