'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { UserPlus, Plus, FileText, MessageSquare, CheckCircle2, AlertCircle, X } from 'lucide-react'
import { LEAD_STATUSES, LEAD_PRIORITIES } from '@/lib/admin/crm'

export function LeadsManager({
  initialLeads,
  staffUsers,
  canWrite,
  isDbReady,
}: {
  initialLeads: any[]
  staffUsers: { id: string; full_name: string; email: string }[]
  canWrite: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [leads, setLeads] = useState(initialLeads)
  const [selectedLead, setSelectedLead] = useState<any | null>(null)
  const [taskTitle, setTaskTitle] = useState('')
  const [commBody, setCommBody] = useState('')
  const [quoteOpen, setQuoteOpen] = useState(false)
  const [quoteSku, setQuoteSku] = useState('')
  const [quoteTitle, setQuoteTitle] = useState('')
  const [quotePrice, setQuotePrice] = useState(0)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const handleStatusChange = async (leadId: string, status: string) => {
    let wonLostReason: string | undefined
    if (status === 'won' || status === 'lost') {
      const promptVal = window.prompt(`Enter ${status} reason (required):`)
      if (!promptVal || promptVal.trim().length < 3) return
      wonLostReason = promptVal.trim()
    }
    const res = await fetch('/api/admin/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadId, status, wonLostReason }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)))
      setFeedback({ ok: true, text: `Lead moved to ${status}.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Failed to update status.' })
    }
  }

  const handleAssign = async (leadId: string, assignedTo: string) => {
    const res = await fetch('/api/admin/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadId, assignedTo: assignedTo || null }),
    })
    if (res.ok) {
      setFeedback({ ok: true, text: 'Lead assignment updated.' })
      router.refresh()
    }
  }

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLead || !taskTitle.trim()) return
    const res = await fetch('/api/admin/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_task', leadId: selectedLead.id, title: taskTitle }),
    })
    if (res.ok) {
      setTaskTitle('')
      setFeedback({ ok: true, text: 'Follow-up task added.' })
      router.refresh()
    }
  }

  const handleAddComm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLead || !commBody.trim()) return
    const res = await fetch('/api/admin/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_comm',
        leadId: selectedLead.id,
        direction: 'outbound',
        channel: 'note',
        body: commBody,
      }),
    })
    if (res.ok) {
      setCommBody('')
      setFeedback({ ok: true, text: 'Communication logged.' })
      router.refresh()
    }
  }

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLead) return
    const res = await fetch('/api/admin/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: selectedLead.customer_id,
        leadId: selectedLead.id,
        items: [{ sku: quoteSku, title: quoteTitle, qty: 1, unitPriceGbp: Number(quotePrice) }],
      }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setQuoteOpen(false)
      setQuoteSku('')
      setQuoteTitle('')
      setQuotePrice(0)
      setFeedback({ ok: true, text: `Quote ${data.quote.quote_number} created.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Failed to create quote.' })
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
          <UserPlus size={18} />
        </div>
        <div>
          <h1 className="text-xl text-ink tracking-tight">Leads & Sales Pipeline</h1>
          <p className="text-xs text-muted">
            Connected enquiry → lead qualification → tasks → quotations → order conversion
          </p>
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

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase migration <code className="text-ink">202612210007_crm_leads_consent_privacy.sql</code>.
          </div>
        ) : leads.length === 0 ? (
          <div className="p-5 text-xs text-muted">No leads recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-4 py-2.5">Lead #</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Stage</th>
                  <th className="px-4 py-2.5">Assigned</th>
                  <th className="px-4 py-2.5 text-right">Est. Value</th>
                  <th className="px-4 py-2.5 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {leads.map((l) => (
                  <tr key={l.id} className="hover:bg-sunken/40">
                    <td className="px-4 py-2.5 font-mono text-ink">{l.lead_number}</td>
                    <td className="px-4 py-2.5">
                      <div className="text-ink">{l.customers?.email ?? '—'}</div>
                      <div className="text-muted capitalize">{l.enquiry_type} · {l.lead_source}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        disabled={!canWrite}
                        value={l.status}
                        onChange={(e) => handleStatusChange(l.id, e.target.value)}
                        className="px-2 py-1 rounded bg-page border border-line text-xs text-ink capitalize"
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        disabled={!canWrite}
                        value={l.assigned_to ?? ''}
                        onChange={(e) => handleAssign(l.id, e.target.value)}
                        className="px-2 py-1 rounded bg-page border border-line text-xs text-body"
                      >
                        <option value="">Unassigned</option>
                        {staffUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.full_name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-right text-ink">
                      {l.estimated_value_gbp ? `£${Number(l.estimated_value_gbp).toFixed(2)}` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-1.5">
                      <button
                        onClick={() => setSelectedLead(l)}
                        className="px-2.5 py-1 rounded bg-page border border-line text-body hover:text-ink"
                      >
                        Tasks & Comms
                      </button>
                      {canWrite && (
                        <button
                          onClick={() => {
                            setSelectedLead(l)
                            setQuoteOpen(true)
                          }}
                          className="px-2.5 py-1 rounded bg-brand/15 border border-brand/30 text-brand"
                        >
                          Quote
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tasks & Communication Modal */}
      {selectedLead && !quoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-xl bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-ink">
                Lead {selectedLead.lead_number} — Tasks & Communications
              </h2>
              <button onClick={() => setSelectedLead(null)} className="text-body">
                <X size={15} />
              </button>
            </div>

            {canWrite && (
              <form onSubmit={handleAddTask} className="flex gap-2">
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Add follow-up task..."
                  className="flex-1 px-3 py-1.5 rounded bg-page border border-line text-xs text-ink"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-brand text-white text-xs font-normal inline-flex items-center gap-1"
                >
                  <Plus size={12} /> Task
                </button>
              </form>
            )}

            {canWrite && (
              <form onSubmit={handleAddComm} className="flex gap-2">
                <input
                  type="text"
                  value={commBody}
                  onChange={(e) => setCommBody(e.target.value)}
                  placeholder="Log call, email, or workshop note..."
                  className="flex-1 px-3 py-1.5 rounded bg-page border border-line text-xs text-ink"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-sunken border border-line text-xs text-ink inline-flex items-center gap-1"
                >
                  <MessageSquare size={12} /> Log
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Customer Quotation Builder Modal */}
      {selectedLead && quoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-md bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-ink flex items-center gap-2">
                <FileText size={15} className="text-brand" />
                <span>Create Quote for {selectedLead.customers?.email}</span>
              </h2>
              <button onClick={() => setQuoteOpen(false)} className="text-body">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleCreateQuote} className="space-y-3">
              <input
                type="text"
                required
                placeholder="SKU (e.g. PB-END-29-M)"
                value={quoteSku}
                onChange={(e) => setQuoteSku(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              />
              <input
                type="text"
                required
                placeholder="Item Title"
                value={quoteTitle}
                onChange={(e) => setQuoteTitle(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              />
              <input
                type="number"
                step="0.01"
                required
                placeholder="Unit Price (GBP)"
                value={quotePrice}
                onChange={(e) => setQuotePrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuoteOpen(false)}
                  className="px-3 py-1.5 rounded bg-page border border-line text-xs text-body"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-brand text-white text-xs font-normal"
                >
                  Create Draft Quote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
