'use client'

import React, { useState } from 'react'
import { LifeBuoy, Lock, Send } from 'lucide-react'

export function SupportManager({
  initialTickets,
  canWrite,
  isDbReady,
}: {
  initialTickets: any[]
  canWrite: boolean
  isDbReady: boolean
}) {
  const [tickets, setTickets] = useState<any[]>(initialTickets)
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(initialTickets[0]?.id ?? null)
  const [messages, setMessages] = useState<any[]>([])
  const [replyBody, setReplyBody] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)
  const [busy, setBusy] = useState(false)

  const selectedTicket = tickets.find((t) => t.id === selectedId) ?? null
  const filtered = tickets.filter((t) => filterStatus === 'all' || t.status === filterStatus)

  const loadMessages = async (ticketId: string) => {
    setSelectedId(ticketId)
    const res = await fetch(`/api/admin/support?ticketId=${encodeURIComponent(ticketId)}`)
    const data = await res.json()
    if (res.ok && data.messages) setMessages(data.messages)
  }

  const handleStatusChange = async (ticketId: string, status: string) => {
    const res = await fetch('/api/admin/support', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketId, status }),
    })
    if (res.ok) {
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status } : t)))
    }
  }

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedId || !replyBody.trim()) return
    setBusy(true)
    const res = await fetch('/api/admin/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reply',
        ticketId: selectedId,
        body: replyBody,
        isInternalNote,
      }),
    })
    const data = await res.json()
    setBusy(false)
    if (res.ok && data.message) {
      setMessages((prev) => [...prev, data.message])
      setReplyBody('')
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
            <LifeBuoy size={18} />
          </div>
          <div>
            <h1 className="text-xl text-ink tracking-tight">Customer Support Tickets</h1>
            <p className="text-xs text-muted">
              Connected to customer profiles, orders and internal staff notes
            </p>
          </div>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-1.5 rounded bg-surface border border-line text-xs text-ink"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="pending_customer">Pending Customer</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {!isDbReady ? (
        <div className="rounded-lg bg-surface border border-line p-5 text-xs text-body">
          Awaiting Supabase migration <code className="text-ink">202612210006</code> & <code className="text-ink">202612210017</code>.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-lg bg-surface border border-line overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-5 text-xs text-muted">No support tickets match this filter.</div>
            ) : (
              <div className="divide-y divide-line">
                {filtered.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => loadMessages(t.id)}
                    className={`w-full text-left p-4 hover:bg-sunken/40 transition-colors ${selectedId === t.id ? 'bg-sunken/60' : ''}`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-mono text-ink">{t.ticket_number}</span>
                      <span className="capitalize text-brand">{t.status.replace(/_/g, ' ')}</span>
                    </div>
                    <div className="text-sm text-ink truncate">{t.subject}</div>
                    <div className="text-xs text-muted mt-1">
                      {t.customers?.email} · Priority: {t.priority}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-lg bg-surface border border-line p-5 space-y-4">
            {!selectedTicket ? (
              <div className="text-xs text-muted">Select a ticket to view the conversation.</div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                  <div>
                    <div className="text-sm text-ink">{selectedTicket.subject}</div>
                    <div className="text-xs text-muted">{selectedTicket.customers?.email}</div>
                  </div>
                  {canWrite && (
                    <select
                      value={selectedTicket.status}
                      onChange={(e) => handleStatusChange(selectedTicket.id, e.target.value)}
                      className="px-2.5 py-1 rounded bg-page border border-line text-xs text-ink"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="pending_customer">Pending Customer</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  )}
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded text-xs border ${
                        m.is_internal_note
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-800'
                          : m.sender_type === 'staff'
                            ? 'bg-brand/10 border-brand/30 text-ink'
                            : 'bg-page border-line text-body'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs uppercase tracking-wider mb-1 opacity-80">
                        <span>{m.is_internal_note ? 'Internal Staff Note (Hidden from Customer)' : m.sender_type}</span>
                        <span>{new Date(m.created_at).toLocaleString('en-GB')}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                    </div>
                  ))}
                </div>

                {canWrite && (
                  <form onSubmit={handleSendReply} className="space-y-2 pt-2 border-t border-line">
                    <textarea
                      rows={3}
                      required
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder={isInternalNote ? 'Write an internal staff note...' : 'Write a reply to the customer...'}
                      className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
                    />
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-1.5 text-xs text-amber-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isInternalNote}
                          onChange={(e) => setIsInternalNote(e.target.checked)}
                        />
                        <Lock size={12} />
                        <span>Internal note only</span>
                      </label>
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-3.5 py-1.5 rounded bg-brand text-white text-xs inline-flex items-center gap-1.5"
                      >
                        <Send size={12} />
                        <span>{busy ? 'Sending...' : 'Send'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
