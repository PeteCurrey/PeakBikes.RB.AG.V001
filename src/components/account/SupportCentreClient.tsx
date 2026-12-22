'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowRight, CheckCircle2, LifeBuoy, Plus } from 'lucide-react'

const CATEGORY_LABELS: Record<string, string> = {
  orders_delivery: 'Orders & Delivery',
  returns_refunds: 'Returns & Refunds',
  bike_components: 'Bike & Components',
  warranty: 'Warranty',
  technical_support: 'Technical Support',
  payments: 'Payments',
  general: 'General Enquiry',
}

export function SupportCentreClient({
  initialTickets,
  orders,
  returns,
  prioritySupportActive = false,
}: {
  initialTickets: any[]
  orders: { id: string; order_number: string }[]
  returns: { id: string; return_number: string }[]
  prioritySupportActive?: boolean
}) {
  const [tickets, setTickets] = useState<any[]>(initialTickets)
  const [statusFilter, setStatusFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('orders_delivery')
  const [priority, setPriority] = useState('normal')
  const [orderId, setOrderId] = useState('')
  const [returnId, setReturnId] = useState('')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const filtered = tickets.filter((t) => statusFilter === 'all' || t.status === statusFilter)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)
    setSubmitting(true)

    const fd = new FormData()
    fd.append('subject', subject)
    fd.append('category', category)
    fd.append('priority', priority)
    fd.append('description', description)
    if (orderId) fd.append('orderId', orderId)
    if (returnId) fd.append('returnId', returnId)
    if (attachment) fd.append('attachment', attachment)

    const res = await fetch('/api/account/support', { method: 'POST', body: fd })
    const data = await res.json()
    setSubmitting(false)

    if (!res.ok) {
      setError(data.error || 'Unable to create support ticket.')
      return
    }

    setSuccessMsg(`Support ticket ${data.ticket?.ticket_number} created.`)
    setShowForm(false)
    setSubject('')
    setDescription('')
    setAttachment(null)

    const listRes = await fetch('/api/account/support')
    const listData = await listRes.json()
    if (listRes.ok && listData.tickets) setTickets(listData.tickets)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'All'],
            ['open', 'Open'],
            ['in_progress', 'In Progress'],
            ['pending_customer', 'Awaiting Response'],
            ['resolved', 'Resolved'],
            ['closed', 'Closed'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`h-8 px-3 rounded-sm border text-xs uppercase tracking-[0.1em] transition-colors ${
                statusFilter === key
                  ? 'bg-av-panel border-av-accent text-av-ivory'
                  : 'border-pb-border text-av-mist hover:text-av-ivory'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="h-10 px-4 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] inline-flex items-center gap-2 hover:bg-pb-orange-bright transition-colors"
        >
          <Plus size={14} />
          <span>{showForm ? 'Close Form' : 'New Support Request'}</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-sm bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 size={15} className="text-pb-success shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-av-panel border border-av-accent/40 rounded-sm p-6 space-y-4">
          <div className="text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
            Create Support Request
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-sm bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="sup-subject" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Subject</label>
              <input id="sup-subject" type="text" required minLength={4} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief summary of your question or issue" className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory" />
            </div>

            <div>
              <label htmlFor="sup-cat" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Category</label>
              <select id="sup-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory">
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sup-pri" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Priority</label>
              <select id="sup-pri" value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory">
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>

            {orders.length > 0 && (
              <div>
                <label htmlFor="sup-ord" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Related Order (optional)</label>
                <select id="sup-ord" value={orderId} onChange={(e) => setOrderId(e.target.value)} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory">
                  <option value="">None</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>{o.order_number}</option>
                  ))}
                </select>
              </div>
            )}

            {returns.length > 0 && (
              <div>
                <label htmlFor="sup-ret" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Related Return (optional)</label>
                <select id="sup-ret" value={returnId} onChange={(e) => setReturnId(e.target.value)} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory">
                  <option value="">None</option>
                  {returns.map((r) => (
                    <option key={r.id} value={r.id}>{r.return_number}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="sup-desc" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Description</label>
            <textarea id="sup-desc" rows={4} required minLength={10} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Provide details so our specialists can assist quickly..." className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory" />
          </div>

          <div>
            <label htmlFor="sup-file" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Attachment (PDF, PNG, JPEG — optional)</label>
            <input id="sup-file" type="file" accept="application/pdf,image/png,image/jpeg" onChange={(e) => setAttachment(e.target.files?.[0] ?? null)} className="text-xs text-av-mist file:mr-3 file:py-2 file:px-3 file:rounded-sm file:border file:border-pb-border file:bg-av-canvas file:text-av-ivory" />
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" disabled={submitting} className="h-10 px-5 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] disabled:opacity-50">
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="h-10 px-4 rounded-sm border border-pb-border text-xs text-av-mist hover:text-av-ivory">
              Cancel
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-av-panel border border-pb-border rounded-sm p-10 text-center space-y-2">
          <LifeBuoy size={22} className="mx-auto text-av-graphite" />
          <h2 className="text-base font-light text-av-ivory">No support tickets found</h2>
          <p className="text-xs text-av-mist max-w-md mx-auto">
            Need help with sizing, an order, warranty, or technical setup? Open a support request above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => (
            <div key={t.id} className="bg-av-panel border border-pb-border rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-mono text-av-mist">{t.ticket_number}</span>
                  <span className="px-2 py-0.5 rounded-sm bg-av-raised border border-pb-border text-[10px] uppercase tracking-[0.12em] text-av-accent">
                    {String(t.status).replace(/_/g, ' ')}
                  </span>
                  {t.is_priority_club && (
                    <span className="px-2 py-0.5 rounded-sm bg-av-accent/15 border border-av-accent/40 text-[10px] uppercase tracking-[0.12em] text-av-accent">
                      Priority Club
                    </span>
                  )}
                  {prioritySupportActive && !t.is_priority_club && (
                    <span className="text-[10px] uppercase tracking-[0.12em] text-av-graphite">
                      Standard
                    </span>
                  )}
                  <span className="text-[10px] uppercase tracking-[0.12em] text-av-graphite">
                    {CATEGORY_LABELS[t.category] ?? t.category}
                  </span>
                </div>
                <div className="text-sm text-av-ivory">{t.subject}</div>
                <div className="text-xs text-av-graphite">
                  Updated {new Date(t.updated_at).toLocaleDateString('en-GB')}
                  {t.orders?.order_number ? ` · Order ${t.orders.order_number}` : ''}
                </div>
              </div>
              <Link href={`/account/support/${t.id}`} className="h-9 px-4 rounded-sm border border-pb-border text-xs text-av-mist hover:text-av-ivory hover:border-av-accent inline-flex items-center gap-1.5 self-start sm:self-auto">
                <span>View Thread</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
