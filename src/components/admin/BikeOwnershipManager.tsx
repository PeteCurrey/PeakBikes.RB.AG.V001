'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

interface BikeOwnershipManagerProps {
  initialBikes: any[]
}

export function BikeOwnershipManager({ initialBikes }: BikeOwnershipManagerProps) {
  const router = useRouter()
  const [bikes, setBikes] = useState(initialBikes)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const filtered = bikes.filter((b) => {
    if (statusFilter && b.verification_status !== statusFilter) return false
    if (!query.trim()) return true
    const cust = Array.isArray(b.customers) ? b.customers[0] : b.customers
    const hay = [
      b.ownership_reference,
      b.manufacturer,
      b.model,
      b.frame_serial_number,
      cust?.email,
      cust?.first_name,
      cust?.last_name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return hay.includes(query.trim().toLowerCase())
  })

  const updateBikeStatus = async (
    bikeId: string,
    verificationStatus: 'verified' | 'rejected' | 'requires_info'
  ) => {
    setMessage(null)
    const res = await fetch('/api/admin/bikes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'verify_bike',
        bike_id: bikeId,
        verification_status: verificationStatus,
      }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setBikes((prev) =>
        prev.map((b) =>
          b.id === bikeId ? { ...b, verification_status: verificationStatus } : b
        )
      )
      setMessage(`Updated bike verification status to ${verificationStatus}.`)
      router.refresh()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search serial, reference, model, or customer email..."
          className="flex-1 min-w-[240px] px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
        >
          <option value="">All Verification Statuses</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="requires_info">Requires Info</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {message && (
        <div className="p-3 border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-xs rounded-sm">
          {message}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="p-6 bg-av-panel border border-pb-border rounded-sm text-xs text-av-mist">
          No registered customer bikes match the current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const cust = Array.isArray(b.customers) ? b.customers[0] : b.customers
            const ord = Array.isArray(b.orders) ? b.orders[0] : b.orders
            return (
              <div
                key={b.id}
                className="bg-av-panel border border-pb-border rounded-sm p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-av-accent">
                    {b.ownership_reference} · {b.verification_status.replace('_', ' ')}
                  </div>
                  <div className="text-sm text-av-ivory font-medium">
                    {b.manufacturer} {b.model} {b.model_year ? `(${b.model_year})` : ''}
                  </div>
                  <div className="text-xs text-av-mist">
                    Serial: {b.frame_serial_number || '—'} · Source: {b.purchase_source}
                    {ord?.order_number ? ` · Order: ${ord.order_number}` : ''}
                  </div>
                  <div className="text-xs text-av-graphite">
                    Customer: {[cust?.first_name, cust?.last_name].filter(Boolean).join(' ') || '—'} ({cust?.email})
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => updateBikeStatus(b.id, 'verified')}
                    className="px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs rounded-sm"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => updateBikeStatus(b.id, 'requires_info')}
                    className="px-3 py-1.5 bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs rounded-sm"
                  >
                    Request Info
                  </button>
                  <button
                    type="button"
                    onClick={() => updateBikeStatus(b.id, 'rejected')}
                    className="px-3 py-1.5 bg-red-500/20 border border-red-500/40 text-red-200 text-xs rounded-sm"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
