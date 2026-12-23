'use client'

import React, { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Boxes, Plus, ClipboardCheck, AlertCircle, CheckCircle2, X } from 'lucide-react'

export function InventoryDashboard({
  initialLevels,
  initialMovements,
  locations,
  brands,
  categories,
  canAdjust,
  canReadCost,
  isDbReady,
}: {
  initialLevels: any[]
  initialMovements: any[]
  locations: { id: string; code: string; name: string }[]
  brands: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  canAdjust: boolean
  canReadCost: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [skuFilter, setSkuFilter] = useState('')
  const [locationFilter, setLocationFilter] = useState('all')
  const [brandFilter, setBrandFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [adjustTarget, setAdjustTarget] = useState<any | null>(null)
  const [movementType, setMovementType] = useState('stock_correction')
  const [qtyDelta, setQtyDelta] = useState<number>(1)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const filtered = useMemo(() => {
    const q = skuFilter.trim().toLowerCase()
    return initialLevels.filter((row) => {
      const v = row.product_variants
      const p = v?.products
      if (locationFilter !== 'all' && row.location_id !== locationFilter) return false
      if (brandFilter !== 'all' && p?.brand_id !== brandFilter) return false
      if (categoryFilter !== 'all' && p?.category_id !== categoryFilter) return false
      if (
        q &&
        !v?.sku?.toLowerCase().includes(q) &&
        !p?.name?.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [initialLevels, skuFilter, locationFilter, brandFilter, categoryFilter])

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, r) => {
        const unitCost = Number(r.product_variants?.cost_price_gbp ?? 0)
        acc.onHand += r.on_hand ?? 0
        acc.available += r.available_to_sell ?? 0
        acc.reserved += r.reserved ?? 0
        acc.incoming += r.incoming ?? 0
        acc.damaged += (r.damaged ?? 0) + (r.quarantined ?? 0)
        acc.value += (r.on_hand ?? 0) * unitCost
        if ((r.available_to_sell ?? 0) > 0 && (r.available_to_sell ?? 0) <= (r.reorder_point ?? 2)) {
          acc.lowStock++
        }
        if ((r.available_to_sell ?? 0) === 0) acc.outOfStock++
        return acc
      },
      { onHand: 0, available: 0, reserved: 0, incoming: 0, damaged: 0, value: 0, lowStock: 0, outOfStock: 0 }
    )
  }, [filtered])

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adjustTarget) return
    setSubmitting(true)
    setFeedback(null)

    const res = await fetch('/api/admin/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        variantId: adjustTarget.variant_id,
        locationId: adjustTarget.location_id,
        movementType,
        qtyDelta: Number(qtyDelta),
        reason,
      }),
    })
    const data = await res.json()
    setSubmitting(false)

    if (!res.ok || !data.ok) {
      setFeedback({ ok: false, text: data.error || 'Adjustment failed.' })
      return
    }

    setFeedback({ ok: true, text: 'Stock movement recorded.' })
    setAdjustTarget(null)
    setReason('')
    router.refresh()
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
            <Boxes size={18} />
          </div>
          <div>
            <h1 className="text-xl text-ink tracking-tight">Inventory & Stock Control</h1>
            <p className="text-xs text-muted">
              Variant/SKU ledger · Available = On Hand − Reserved − Damaged − Quarantined
            </p>
          </div>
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

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'On Hand', value: isDbReady ? totals.onHand : '—' },
          { label: 'Available', value: isDbReady ? totals.available : '—' },
          { label: 'Reserved', value: isDbReady ? totals.reserved : '—' },
          { label: 'Incoming', value: isDbReady ? totals.incoming : '—' },
          { label: 'Damaged / Quar.', value: isDbReady ? totals.damaged : '—' },
          { label: 'Low Stock', value: isDbReady ? totals.lowStock : '—' },
          { label: 'Out of Stock', value: isDbReady ? totals.outOfStock : '—' },
          {
            label: 'Stock Value',
            value: isDbReady && canReadCost ? `£${totals.value.toFixed(0)}` : '—',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="p-3 rounded-lg bg-surface border border-line">
            <div className="text-xs text-muted">{kpi.label}</div>
            <div className="text-lg text-ink mt-1 font-normal">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="p-3 rounded-lg bg-surface border border-line flex flex-wrap gap-2.5">
        <input
          type="text"
          value={skuFilter}
          onChange={(e) => setSkuFilter(e.target.value)}
          placeholder="Filter by SKU or product name..."
          className="flex-1 min-w-[200px] px-3 py-1.5 rounded bg-page border border-line text-xs text-ink"
        />
        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Locations</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <select
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Inventory Levels Table */}
      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase migration <code className="text-ink">202612210004_inventory_suppliers_po.sql</code>.
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5 text-xs text-muted">No inventory records match the filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-3 py-2.5">SKU / Variant</th>
                  <th className="px-3 py-2.5">Location</th>
                  <th className="px-3 py-2.5 text-right">On Hand</th>
                  <th className="px-3 py-2.5 text-right">Reserved</th>
                  <th className="px-3 py-2.5 text-right">Available</th>
                  <th className="px-3 py-2.5 text-right">Incoming</th>
                  <th className="px-3 py-2.5 text-right">Dmg / Quar</th>
                  {canAdjust && <th className="px-3 py-2.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-sunken/40">
                    <td className="px-3 py-2.5">
                      <div className="text-ink">{row.product_variants?.products?.name}</div>
                      <div className="text-xs font-mono text-muted">
                        {row.product_variants?.sku} · {row.product_variants?.title}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-body">{row.stock_locations?.name}</td>
                    <td className="px-3 py-2.5 text-right text-ink">{row.on_hand}</td>
                    <td className="px-3 py-2.5 text-right text-amber-800">{row.reserved}</td>
                    <td className="px-3 py-2.5 text-right text-success">{row.available_to_sell}</td>
                    <td className="px-3 py-2.5 text-right text-brand">{row.incoming}</td>
                    <td className="px-3 py-2.5 text-right text-rose-700">
                      {(row.damaged ?? 0) + (row.quarantined ?? 0)}
                    </td>
                    {canAdjust && (
                      <td className="px-3 py-2.5 text-right">
                        <button
                          onClick={() => setAdjustTarget(row)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-page border border-line text-body hover:text-ink"
                        >
                          <Plus size={11} />
                          <span>Adjust</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Stock Movements Ledger */}
      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center gap-2 text-sm text-ink">
          <ClipboardCheck size={15} className="text-brand" />
          <span>Recent Stock Movements (Immutable Ledger)</span>
        </div>
        {initialMovements.length === 0 ? (
          <div className="p-4 text-xs text-muted">No stock movements recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">SKU</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2 text-right">Before → After</th>
                  <th className="px-3 py-2">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {initialMovements.map((m) => (
                  <tr key={m.id} className="hover:bg-sunken/40">
                    <td className="px-3 py-2 text-muted whitespace-nowrap">
                      {new Date(m.created_at).toLocaleString('en-GB')}
                    </td>
                    <td className="px-3 py-2 font-mono text-ink">{m.product_variants?.sku}</td>
                    <td className="px-3 py-2 font-mono text-brand">{m.movement_type}</td>
                    <td className="px-3 py-2 text-right text-body">
                      {m.qty_before} → {m.qty_after} ({m.qty_change >= 0 ? `+${m.qty_change}` : m.qty_change})
                    </td>
                    <td className="px-3 py-2 text-body">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stock Adjustment Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-md bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-ink">
                Record Stock Movement ({adjustTarget.product_variants?.sku})
              </h2>
              <button onClick={() => setAdjustTarget(null)} className="text-body">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-body mb-1">Movement Type</label>
                <select
                  value={movementType}
                  onChange={(e) => setMovementType(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
                >
                  <option value="stock_correction">Stock Correction</option>
                  <option value="goods_received">Goods Received</option>
                  <option value="damaged">Damaged Goods</option>
                  <option value="quarantined">Quarantined Goods</option>
                  <option value="supplier_return">Supplier Return</option>
                  <option value="customer_return">Customer Return</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-body mb-1">Quantity Delta (e.g. +5 or -2)</label>
                <input
                  type="number"
                  required
                  value={qtyDelta}
                  onChange={(e) => setQtyDelta(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
                />
              </div>
              <div>
                <label className="block text-xs text-body mb-1">Audit Reason</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Cycle count variance verified"
                  className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="px-3 py-1.5 rounded bg-page border border-line text-xs text-body"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded bg-brand text-white text-xs font-normal"
                >
                  {submitting ? 'Saving...' : 'Commit Movement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
