'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { RotateCcw, Plus, CheckCircle2, AlertCircle, X } from 'lucide-react'

export function ReturnsManager({
  initialReturns,
  eligibleOrders,
  canRefund,
  isDbReady,
}: {
  initialReturns: any[]
  eligibleOrders: any[]
  canRefund: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [orderId, setOrderId] = useState(eligibleOrders[0]?.id ?? '')
  const [orderItemId, setOrderItemId] = useState('')
  const [qtyReturned, setQtyReturned] = useState(1)
  const [disposition, setDisposition] = useState<'restock' | 'damaged' | 'quarantined'>('restock')
  const [refundAmountGbp, setRefundAmountGbp] = useState(0)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const selectedOrder = eligibleOrders.find((o) => o.id === orderId)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const targetItem = orderItemId || selectedOrder?.order_items?.[0]?.id
    if (!orderId || busy) return
    setBusy(true)

    const res = await fetch('/api/admin/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        reason,
        refundAmountGbp: Number(refundAmountGbp),
        items:
          targetItem && qtyReturned > 0
            ? [{ orderItemId: targetItem, qtyReturned: Number(qtyReturned), disposition }]
            : [],
      }),
    }).catch(() => null)
    const data = (await res?.json().catch(() => null)) ?? {}
    setBusy(false)
    if (res?.ok && data.ok) {
      setModalOpen(false)
      setReason('')
      setFeedback({ ok: true, text:
          data.refundRecord?.status === 'pending_provider'
            ? `Return ${data.returnRecord.return_number} registered. The refund is not confirmed yet: check it in Stripe before trying again.`
            : `Return ${data.returnRecord.return_number} registered.`,
      })
      router.refresh()
    } else {
      setModalOpen(false)
      setFeedback({ ok: false, text: data.error || 'We could not confirm this. Check the list and Stripe before trying again.' })
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
            <RotateCcw size={18} />
          </div>
          <div>
            <h1 className="text-xl text-av-ivory tracking-tight">Returns & Refunds</h1>
            <p className="text-xs text-av-graphite">
              Register returns, set stock disposition (restock / damaged / quarantined), and initiate provider refunds
            </p>
          </div>
        </div>
        {canRefund && eligibleOrders.length > 0 && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-av-accent text-av-abyss text-xs font-normal"
          >
            <Plus size={14} /> Register Return
          </button>
        )}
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

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210005_orders_payments_fulfilment_returns.sql</code>.
          </div>
        ) : initialReturns.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No returns or refunds recorded yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Return #</th>
                <th className="px-4 py-2.5">Order #</th>
                <th className="px-4 py-2.5">Reason</th>
                <th className="px-4 py-2.5 text-right">Refund</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {initialReturns.map((r) => (
                <tr key={r.id} className="hover:bg-av-raised/40">
                  <td className="px-4 py-2.5 font-mono text-av-ivory">{r.return_number}</td>
                  <td className="px-4 py-2.5 font-mono text-av-mist">{r.orders?.order_number}</td>
                  <td className="px-4 py-2.5 text-av-mist">{r.reason}</td>
                  <td className="px-4 py-2.5 text-right text-av-ivory">
                    £{Number(r.refund_amount_gbp).toFixed(2)}
                  </td>
                  <td className="px-4 py-2.5 capitalize text-av-accent">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-av-abyss/80 px-4">
          <div className="w-full max-w-md bg-av-panel border border-pb-border rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-av-ivory">Register Customer Return & Refund</h2>
              <button onClick={() => setModalOpen(false)} className="text-av-mist">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <select
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
              >
                {eligibleOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.order_number} · {o.customer_email}
                  </option>
                ))}
              </select>
              {selectedOrder?.order_items?.length > 0 && (
                <select
                  value={orderItemId || selectedOrder.order_items[0].id}
                  onChange={(e) => setOrderItemId(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                >
                  {selectedOrder.order_items.map((it: any) => (
                    <option key={it.id} value={it.id}>
                      {it.sku} · {it.product_name}
                    </option>
                  ))}
                </select>
              )}
              <p className="text-av-mist">Quantity returned (0 if never sent), condition, refund in £</p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  aria-label="Quantity returned (0 if the goods were never sent)"
                  title="Quantity returned. Use 0 to refund goods that were never sent."
                  min={0}
                  value={qtyReturned}
                  onChange={(e) => setQtyReturned(Number(e.target.value))}
                  className="px-2.5 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
                <select
                  value={disposition}
                  onChange={(e) => setDisposition(e.target.value as any)}
                  className="px-2 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                >
                  <option value="restock">Restock</option>
                  <option value="damaged">Damaged</option>
                  <option value="quarantined">Quarantined</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="Refund £"
                  value={refundAmountGbp}
                  onChange={(e) => setRefundAmountGbp(Number(e.target.value))}
                  className="px-2.5 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
              </div>
              <input
                type="text"
                required
                minLength={3}
                placeholder="Return / Inspection Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-av-canvas border border-pb-border text-av-mist"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="disabled:opacity-50 px-4 py-1.5 rounded bg-av-accent text-av-abyss font-normal"
                >
                  Submit Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
