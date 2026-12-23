'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ClipboardList, Plus, PackageCheck, Send, XCircle, CheckCircle2, AlertCircle, X } from 'lucide-react'

export function PurchaseOrdersManager({
  initialOrders,
  suppliers,
  locations,
  variants,
  canWrite,
  isDbReady,
}: {
  initialOrders: any[]
  suppliers: { id: string; name: string }[]
  locations: { id: string; name: string }[]
  variants: { id: string; sku: string; title: string; cost_price_gbp?: number | null }[]
  canWrite: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [receiveTarget, setReceiveTarget] = useState<any | null>(null)
  const [receiveQuantities, setReceiveQuantities] = useState<Record<string, number>>({})
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '')
  const [locationId, setLocationId] = useState(locations[0]?.id ?? '')
  const [variantId, setVariantId] = useState(variants[0]?.id ?? '')
  const [qtyOrdered, setQtyOrdered] = useState(5)
  const [unitCostGbp, setUnitCostGbp] = useState(0)
  const [expectedDate, setExpectedDate] = useState('')
  const [submitNow, setSubmitNow] = useState(true)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    const res = await fetch('/api/admin/purchase-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplierId,
        locationId,
        expectedDeliveryDate: expectedDate || null,
        submitImmediately: submitNow,
        items: [{ variantId, qtyOrdered: Number(qtyOrdered), unitCostGbp: Number(unitCostGbp) }],
      }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setCreateOpen(false)
      setFeedback({ ok: true, text: `PO ${data.purchaseOrder.po_number} created.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Failed to create purchase order.' })
    }
  }

  const handlePoAction = async (purchaseOrderId: string, action: 'submit' | 'cancel') => {
    const res = await fetch('/api/admin/purchase-orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ purchaseOrderId, action }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setFeedback({ ok: true, text: `PO updated to ${data.status}.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'PO update failed.' })
    }
  }

  const handleReceiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!receiveTarget) return
    const receipts = Object.entries(receiveQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qtyToReceive]) => ({ itemId, qtyToReceive }))

    if (receipts.length === 0) return

    const res = await fetch('/api/admin/purchase-orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'receive',
        purchaseOrderId: receiveTarget.id,
        receipts,
      }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setReceiveTarget(null)
      setFeedback({ ok: true, text: `Goods received. PO status: ${data.status}.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Goods receipt failed.' })
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
            <ClipboardList size={18} />
          </div>
          <div>
            <h1 className="text-xl text-ink tracking-tight">Purchase Orders</h1>
            <p className="text-xs text-muted">
              Create, submit, partially receive goods into ledger, and cancel backorders
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand text-white text-xs font-normal"
          >
            <Plus size={14} /> New Purchase Order
          </button>
        )}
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

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase migration <code className="text-ink">202612210004_inventory_suppliers_po.sql</code>.
          </div>
        ) : initialOrders.length === 0 ? (
          <div className="p-5 text-xs text-muted">No purchase orders created yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-4 py-2.5">PO #</th>
                  <th className="px-4 py-2.5">Supplier</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Expected</th>
                  <th className="px-4 py-2.5">Progress</th>
                  <th className="px-4 py-2.5">Status</th>
                  {canWrite && <th className="px-4 py-2.5 text-right">Workflow</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {initialOrders.map((po) => {
                  const items = (po.purchase_order_items as any[]) ?? []
                  const ordered = items.reduce((s, i) => s + (i.qty_ordered ?? 0), 0)
                  const received = items.reduce((s, i) => s + (i.qty_received ?? 0), 0)
                  return (
                    <tr key={po.id} className="hover:bg-sunken/40">
                      <td className="px-4 py-2.5 font-mono text-ink">{po.po_number}</td>
                      <td className="px-4 py-2.5 text-body">{po.suppliers?.name}</td>
                      <td className="px-4 py-2.5 text-body">{po.stock_locations?.name}</td>
                      <td className="px-4 py-2.5 text-muted">{po.expected_delivery_date ?? '—'}</td>
                      <td className="px-4 py-2.5 text-body">
                        {received} / {ordered} units
                      </td>
                      <td className="px-4 py-2.5 capitalize text-brand">{po.status}</td>
                      {canWrite && (
                        <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                          {po.status === 'draft' && (
                            <button
                              onClick={() => handlePoAction(po.id, 'submit')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-page border border-line text-ink"
                            >
                              <Send size={11} /> Submit
                            </button>
                          )}
                          {(po.status === 'submitted' || po.status === 'partially_received') && (
                            <button
                              onClick={() => {
                                const initQty: Record<string, number> = {}
                                for (const item of items) {
                                  initQty[item.id] = Math.max(0, item.qty_ordered - item.qty_received)
                                }
                                setReceiveQuantities(initQty)
                                setReceiveTarget(po)
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-success/15 border border-success/30 text-success"
                            >
                              <PackageCheck size={11} /> Receive
                            </button>
                          )}
                          {po.status !== 'received' && po.status !== 'cancelled' && (
                            <button
                              onClick={() => handlePoAction(po.id, 'cancel')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/10 border border-rose-500/30 text-rose-700"
                            >
                              <XCircle size={11} /> Cancel
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create PO Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-lg bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-ink">Create Purchase Order</h2>
              <button onClick={() => setCreateOpen(false)} className="text-body">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <select
                required
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-ink"
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.sku} · {v.title}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Qty"
                  value={qtyOrdered}
                  onChange={(e) => setQtyOrdered(Number(e.target.value))}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  placeholder="Unit Cost £"
                  value={unitCostGbp}
                  onChange={(e) => setUnitCostGbp(Number(e.target.value))}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
                <input
                  type="date"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
              </div>
              <label className="flex items-center gap-2 text-body">
                <input
                  type="checkbox"
                  checked={submitNow}
                  onChange={(e) => setSubmitNow(e.target.checked)}
                />
                <span>Submit immediately (adds to incoming stock)</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3 py-1.5 rounded bg-page border border-line text-body"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-brand text-white font-normal"
                >
                  Create PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receive Goods Modal */}
      {receiveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-lg bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-ink">Receive Goods — {receiveTarget.po_number}</h2>
              <button onClick={() => setReceiveTarget(null)} className="text-body">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleReceiveSubmit} className="space-y-3 text-xs">
              {(receiveTarget.purchase_order_items ?? []).map((item: any) => {
                const remaining = Math.max(0, item.qty_ordered - item.qty_received)
                return (
                  <div key={item.id} className="flex items-center justify-between gap-3 p-2.5 rounded bg-page border border-line">
                    <div>
                      <div className="font-mono text-ink">{item.product_variants?.sku}</div>
                      <div className="text-muted">Remaining: {remaining}</div>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={remaining}
                      value={receiveQuantities[item.id] ?? 0}
                      onChange={(e) =>
                        setReceiveQuantities((prev) => ({
                          ...prev,
                          [item.id]: Number(e.target.value),
                        }))
                      }
                      className="w-24 px-2 py-1 rounded bg-surface border border-line text-ink"
                    />
                  </div>
                )
              })}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReceiveTarget(null)}
                  className="px-3 py-1.5 rounded bg-page border border-line text-body"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-success text-white font-normal"
                >
                  Commit Goods Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
