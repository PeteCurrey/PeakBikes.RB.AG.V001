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
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Star size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Product Reviews Moderation</h1>
          <p className="text-xs text-av-graphite">
            Approve or reject customer product reviews before storefront publication
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-av-mist">
            Awaiting Supabase migration <code className="text-av-ivory">202612210006_atomic_orders_shipping_crm.sql</code>.
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No product reviews submitted yet.</div>
        ) : (
          <div className="divide-y divide-pb-border/60">
            {reviews.map((r) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-av-ivory">
                    {r.products?.name} · {r.rating}/5 ★ · {r.author_name}
                  </div>
                  <div className="text-xs text-av-mist">{r.body}</div>
                  <div className="text-[11px] text-av-graphite capitalize">Status: {r.status}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleModerate(r.id, 'approved')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-pb-success/15 border border-pb-success/30 text-xs text-pb-success"
                  >
                    <Check size={12} /> Approve
                  </button>
                  <button
                    onClick={() => handleModerate(r.id, 'rejected')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300"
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
