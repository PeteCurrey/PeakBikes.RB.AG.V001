'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Star, Check, X } from 'lucide-react'

export function ReviewsModerationList({
  initialReviews,
  isDbReady,
}: {
  initialReviews: any[]
  isDbReady: boolean
}) {
  const router = useRouter()
  const [reviews, setReviews] = useState(initialReviews)

  const handleModerate = async (reviewId: string, status: 'approved' | 'rejected') => {
    const res = await fetch('/api/admin/reviews', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewId, status }),
    })
    if (res.ok) {
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, status } : r)))
      router.refresh()
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
          <Star size={18} />
        </div>
        <div>
          <h1 className="text-xl text-ink tracking-tight">Product Reviews Moderation</h1>
          <p className="text-xs text-muted">
            Approve or reject customer product reviews before storefront publication
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase migration <code className="text-ink">202612210006_atomic_orders_shipping_crm.sql</code>.
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-5 text-xs text-muted">No product reviews submitted yet.</div>
        ) : (
          <div className="divide-y divide-line">
            {reviews.map((r) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-ink">
                    {r.products?.name} · {r.rating}/5 ★ · {r.author_name}
                  </div>
                  <div className="text-xs text-body">{r.body}</div>
                  <div className="text-xs text-muted capitalize">Status: {r.status}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleModerate(r.id, 'approved')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-success/15 border border-success/30 text-xs text-success"
                  >
                    <Check size={12} /> Approve
                  </button>
                  <button
                    onClick={() => handleModerate(r.id, 'rejected')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700"
                  >
                    <X size={12} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
