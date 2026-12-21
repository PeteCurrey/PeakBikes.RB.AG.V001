'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowRight, CheckCircle2, Plus, RotateCcw } from 'lucide-react'

const REASON_LABELS: Record<string, string> = {
  wrong_size_or_fit: 'Wrong size or fit',
  not_as_expected: 'Not as expected',
  damaged_in_transit: 'Damaged in transit',
  faulty_or_defective: 'Faulty or defective',
  wrong_item_received: 'Wrong item received',
  changed_mind: 'Changed mind (unused)',
  warranty_claim: 'Warranty claim',
}

export function ReturnsCentreClient({
  initialReturns,
  eligibleOrders,
}: {
  initialReturns: any[]
  eligibleOrders: any[]
}) {
  const [returnsList, setReturnsList] = useState<any[]>(initialReturns)
  const [showForm, setShowForm] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState<string>(eligibleOrders[0]?.id ?? '')
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({})
  const [reason, setReason] = useState('wrong_size_or_fit')
  const [customerNotes, setCustomerNotes] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const currentOrder = eligibleOrders.find((o) => o.id === selectedOrderId) ?? null

  const toggleItemQty = (orderItemId: string, maxQty: number, checked: boolean) => {
    setSelectedItems((prev) => {
      const next = { ...prev }
      if (!checked) {
        delete next[orderItemId]
      } else {
        next[orderItemId] = Math.min(maxQty, next[orderItemId] || 1)
      }
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    const items = Object.entries(selectedItems)
      .filter(([, qty]) => qty > 0)
      .map(([orderItemId, qty]) => ({ orderItemId, qty }))

    if (!selectedOrderId || items.length === 0) {
      setError('Please select at least one eligible item to return.')
      return
    }

    setSubmitting(true)
    const fd = new FormData()
    fd.append('orderId', selectedOrderId)
    fd.append('reason', reason)
    fd.append('customerNotes', customerNotes)
    fd.append('items', JSON.stringify(items))
    if (attachment) fd.append('attachment', attachment)

    const res = await fetch('/api/account/returns', { method: 'POST', body: fd })
    const data = await res.json()
    setSubmitting(false)

    if (!res.ok) {
      setError(data.error || 'Unable to submit return request.')
      return
    }

    setSuccessMsg(`Return ${data.returnRecord?.return_number} submitted for review.`)
    setShowForm(false)
    setCustomerNotes('')
    setSelectedItems({})
    setAttachment(null)

    const listRes = await fetch('/api/account/returns')
    const listData = await listRes.json()
    if (listRes.ok && listData.returns) setReturnsList(listData.returns)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-av-mist">
          {eligibleOrders.length > 0
            ? `${eligibleOrders.length} eligible order${eligibleOrders.length === 1 ? '' : 's'} available for return.`
            : 'No orders currently eligible for return.'}
        </div>
        {eligibleOrders.length > 0 && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="h-10 px-4 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] inline-flex items-center gap-2 hover:bg-pb-orange-bright transition-colors"
          >
            <Plus size={14} />
            <span>{showForm ? 'Close Return Form' : 'Request a Return'}</span>
          </button>
        )}
      </div>

      {successMsg && (
        <div className="p-4 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 size={15} className="text-pb-success shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {showForm && currentOrder && (
        <form onSubmit={handleSubmit} className="bg-av-panel border border-av-accent/40 rounded-sm p-6 space-y-5">
          <div className="text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
            Initiate Return Request
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-sm bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="ret-order" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
              Select Eligible Order
            </label>
            <select
              id="ret-order"
              value={selectedOrderId}
              onChange={(e) => {
                setSelectedOrderId(e.target.value)
                setSelectedItems({})
              }}
              className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory"
            >
              {eligibleOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} · £{o.totalGbp.toFixed(2)} ({new Date(o.createdAt).toLocaleDateString('en-GB')})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="text-xs uppercase tracking-[0.12em] text-av-mist">Select Items & Quantities</div>
            <div className="divide-y divide-pb-border border border-pb-border rounded-sm bg-av-canvas">
              {currentOrder.items
                .filter((i: any) => i.returnableQty > 0)
                .map((item: any) => {
                  const checked = Boolean(selectedItems[item.id])
                  return (
                    <div key={item.id} className="p-3.5 flex items-center justify-between gap-4">
                      <label className="flex items-center gap-3 cursor-pointer text-xs text-av-ivory">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => toggleItemQty(item.id, item.returnableQty, e.target.checked)}
                        />
                        <span>
                          {item.productName} — <span className="text-av-mist">{item.variantTitle}</span> (£{item.unitPriceGbp.toFixed(2)})
                        </span>
                      </label>
                      {checked && (
                        <select
                          aria-label={`Quantity for ${item.productName}`}
                          value={selectedItems[item.id]}
                          onChange={(e) =>
                            setSelectedItems((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                          }
                          className="px-2 py-1 rounded-sm bg-av-panel border border-pb-border text-xs text-av-ivory"
                        >
                          {Array.from({ length: item.returnableQty }, (_, idx) => idx + 1).map((n) => (
                            <option key={n} value={n}>
                              Qty {n}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )
                })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ret-reason" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                Return Reason
              </label>
              <select
                id="ret-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory"
              >
                {Object.entries(REASON_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ret-photo" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
                Supporting Photo / PDF (optional, max 10MB)
              </label>
              <input
                id="ret-photo"
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
                className="w-full text-xs text-av-mist file:mr-3 file:py-2 file:px-3 file:rounded-sm file:border file:border-pb-border file:bg-av-canvas file:text-av-ivory"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ret-notes" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">
              Additional Details
            </label>
            <textarea
              id="ret-notes"
              rows={3}
              required
              minLength={5}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Describe the condition of the item(s) or reason for return..."
              className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-5 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Return Request'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-10 px-4 rounded-sm border border-pb-border text-xs text-av-mist hover:text-av-ivory"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {returnsList.length === 0 ? (
        <div className="bg-av-panel border border-pb-border rounded-sm p-10 text-center space-y-2">
          <RotateCcw size={22} className="mx-auto text-av-graphite" />
          <h2 className="text-base font-light text-av-ivory">No return requests yet</h2>
          <p className="text-xs text-av-mist max-w-md mx-auto">
            If you need to return an item from a recent order, you can initiate a return request above and track its inspection and refund progress here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {returnsList.map((ret) => {
            const refund = (ret.order_refunds as any[])?.[0]
            return (
              <div key={ret.id} className="bg-av-panel border border-pb-border rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm text-av-ivory font-normal">{ret.return_number}</span>
                    <span className="px-2 py-0.5 rounded-sm bg-av-raised border border-pb-border text-[10px] uppercase tracking-[0.12em] text-av-accent">
                      {String(ret.status).replace(/_/g, ' ')}
                    </span>
                    {refund && (
                      <span className="px-2 py-0.5 rounded-sm bg-av-canvas border border-pb-border text-[10px] uppercase tracking-[0.12em] text-pb-success">
                        Refund: £{Number(refund.amount_gbp).toFixed(2)} ({String(refund.status).replace(/_/g, ' ')})
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-av-graphite">
                    Order {ret.orders?.order_number} · Reason: {REASON_LABELS[ret.reason] ?? ret.reason} ·{' '}
                    {new Date(ret.created_at).toLocaleDateString('en-GB')}
                  </div>
                </div>
                <Link
                  href={`/account/returns/${ret.id}`}
                  className="h-9 px-4 rounded-sm border border-pb-border text-xs text-av-mist hover:text-av-ivory hover:border-av-accent inline-flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <span>View Progress</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
