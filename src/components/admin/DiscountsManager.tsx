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
    <div className="space-y-5 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
            <Percent size={18} />
          </div>
          <div>
            <h1 className="text-xl text-av-ivory tracking-tight">Discounts & Promotions</h1>
            <p className="text-xs text-av-graphite">
              Percentage, fixed GBP, free delivery, multi-buy, bundles, exclusions, stacking & usage limits
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-av-accent text-av-abyss text-xs font-normal"
          >
            <Plus size={14} /> Create Discount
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
            Awaiting Supabase migration <code className="text-av-ivory">202612210011_discount_lifecycle_automations_reports.sql</code>.
          </div>
        ) : initialDiscounts.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No discounts created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Scope & Type</th>
                <th className="px-4 py-2.5">Segment</th>
                <th className="px-4 py-2.5 text-right">Value</th>
                <th className="px-4 py-2.5 text-right">Uses</th>
                <th className="px-4 py-2.5">Stackable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {initialDiscounts.map((d) => (
                <tr key={d.id} className="hover:bg-av-raised/40">
                  <td className="px-4 py-2.5">
                    <div className="font-mono text-av-ivory">{d.code}</div>
                    <div className="text-av-graphite">{d.title}</div>
                  </td>
                  <td className="px-4 py-2.5 text-av-mist capitalize">
                    {d.scope} · {d.discount_type}
                  </td>
                  <td className="px-4 py-2.5 text-av-mist capitalize">{d.customer_segment}</td>
                  <td className="px-4 py-2.5 text-right text-av-ivory">{d.value}</td>
                  <td className="px-4 py-2.5 text-right text-av-mist">
                    {d.uses_count}{d.max_uses ? ` / ${d.max_uses}` : ''}
                  </td>
                  <td className="px-4 py-2.5 text-av-mist">{d.is_stackable ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-av-abyss/80 px-4">
          <div className="w-full max-w-lg bg-av-panel border border-pb-border rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-av-ivory">Create Discount / Promotion</h2>
              <button onClick={() => setModalOpen(false)} className="text-av-mist">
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
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border font-mono text-av-ivory"
                />
                <input
                  type="text"
                  required
                  placeholder="Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                  className="px-2 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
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
                  className="px-2 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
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
                  className="px-2 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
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
                  <label className="block text-[10px] text-av-graphite mb-1">Value</label>
                  <input
                    type="number"
                    step="0.01"
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded bg-av-canvas border border-pb-border text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-av-graphite mb-1">Min Spend £</label>
                  <input
                    type="number"
                    step="0.01"
                    value={minOrderGbp}
                    onChange={(e) => setMinOrderGbp(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded bg-av-canvas border border-pb-border text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-av-graphite mb-1">Max Uses</label>
                  <input
                    type="number"
                    placeholder="∞"
                    value={maxUses}
                    onChange={(e) => setMaxUses(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-av-canvas border border-pb-border text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-av-graphite mb-1">Per Cust.</label>
                  <input
                    type="number"
                    value={perCustomerLimit}
                    onChange={(e) => setPerCustomerLimit(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-av-canvas border border-pb-border text-av-ivory"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-av-graphite mb-1">Starts At</label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-av-canvas border border-pb-border text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-av-graphite mb-1">Ends At</label>
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-av-canvas border border-pb-border text-av-ivory"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-av-mist">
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
                  className="px-3 py-1.5 rounded bg-av-canvas border border-pb-border text-av-mist"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-av-accent text-av-abyss font-normal"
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
