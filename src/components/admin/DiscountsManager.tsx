'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Percent, Plus, CheckCircle2, AlertCircle, X } from 'lucide-react'
import { CUSTOMER_SEGMENTS, DISCOUNT_SCOPES, DISCOUNT_TYPES } from '@/lib/admin/marketing'

export function DiscountsManager({
  initialDiscounts,
  canWrite,
  isDbReady,
}: {
  initialDiscounts: any[]
  canWrite: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [code, setCode] = useState('')
  const [title, setTitle] = useState('')
  const [discountType, setDiscountType] = useState('percentage')
  const [scope, setScope] = useState('basket')
  const [value, setValue] = useState(10)
  const [minOrderGbp, setMinOrderGbp] = useState(0)
  const [maxUses, setMaxUses] = useState('')
  const [perCustomerLimit, setPerCustomerLimit] = useState('1')
  const [customerSegment, setCustomerSegment] = useState('all')
  const [isStackable, setIsStackable] = useState(false)
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    const res = await fetch('/api/admin/marketing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        title,
        discountType,
        scope,
        value: Number(value),
        minOrderGbp: Number(minOrderGbp),
        maxUses: maxUses ? Number(maxUses) : null,
        perCustomerLimit: perCustomerLimit ? Number(perCustomerLimit) : null,
        customerSegment,
        isStackable,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
        isActive: true,
      }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setModalOpen(false)
      setCode('')
      setTitle('')
      setFeedback({ ok: true, text: `Discount ${data.discount.code} saved.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Failed to save discount.' })
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
            <Percent size={18} />
          </div>
          <div>
            <h1 className="text-xl text-ink tracking-tight">Discounts & Promotions</h1>
            <p className="text-xs text-muted">
              Percentage, fixed GBP, free delivery, multi-buy, bundles, exclusions, stacking & usage limits
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand text-white text-xs font-normal"
          >
            <Plus size={14} /> Create Discount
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
            Awaiting Supabase migration <code className="text-ink">202612210011_discount_lifecycle_automations_reports.sql</code>.
          </div>
        ) : initialDiscounts.length === 0 ? (
          <div className="p-5 text-xs text-muted">No discounts created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
              <tr>
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Scope & Type</th>
                <th className="px-4 py-2.5">Segment</th>
                <th className="px-4 py-2.5 text-right">Value</th>
                <th className="px-4 py-2.5 text-right">Uses</th>
                <th className="px-4 py-2.5">Stackable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {initialDiscounts.map((d) => (
                <tr key={d.id} className="hover:bg-sunken/40">
                  <td className="px-4 py-2.5">
                    <div className="font-mono text-ink">{d.code}</div>
                    <div className="text-muted">{d.title}</div>
                  </td>
                  <td className="px-4 py-2.5 text-body capitalize">
                    {d.scope} · {d.discount_type}
                  </td>
                  <td className="px-4 py-2.5 text-body capitalize">{d.customer_segment}</td>
                  <td className="px-4 py-2.5 text-right text-ink">{d.value}</td>
                  <td className="px-4 py-2.5 text-right text-body">
                    {d.uses_count}{d.max_uses ? ` / ${d.max_uses}` : ''}
                  </td>
                  <td className="px-4 py-2.5 text-body">{d.is_stackable ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-lg bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-ink">Create Discount / Promotion</h2>
              <button onClick={() => setModalOpen(false)} className="text-body">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. TRAIL10)"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="px-3 py-2 rounded bg-page border border-line font-mono text-ink"
                />
                <input
                  type="text"
                  required
                  placeholder="Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                  className="px-2 py-2 rounded bg-page border border-line text-ink"
                >
                  {DISCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="px-2 py-2 rounded bg-page border border-line text-ink"
                >
                  {DISCOUNT_SCOPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={customerSegment}
                  onChange={(e) => setCustomerSegment(e.target.value)}
                  className="px-2 py-2 rounded bg-page border border-line text-ink"
                >
                  {CUSTOMER_SEGMENTS.map((seg) => (
                    <option key={seg} value={seg}>
                      {seg}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-xs text-muted mb-1">Value</label>
                  <input
                    type="number"
                    step="0.01"
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded bg-page border border-line text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Min Spend £</label>
                  <input
                    type="number"
                    step="0.01"
                    value={minOrderGbp}
                    onChange={(e) => setMinOrderGbp(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded bg-page border border-line text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Max Uses</label>
                  <input
                    type="number"
                    placeholder="∞"
                    value={maxUses}
                    onChange={(e) => setMaxUses(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-page border border-line text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Per Cust.</label>
                  <input
                    type="number"
                    value={perCustomerLimit}
                    onChange={(e) => setPerCustomerLimit(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-page border border-line text-ink"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-muted mb-1">Starts At</label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-page border border-line text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Ends At</label>
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-page border border-line text-ink"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-body">
                <input
                  type="checkbox"
                  checked={isStackable}
                  onChange={(e) => setIsStackable(e.target.checked)}
                />
                <span>Allow stacking with other stackable promotions</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-page border border-line text-body"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-brand text-white font-normal"
                >
                  Save Discount
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
