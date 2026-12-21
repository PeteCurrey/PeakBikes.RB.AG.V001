'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Factory, Plus, Edit3, CheckCircle2, AlertCircle, X } from 'lucide-react'

export function SuppliersManager({
  initialSuppliers,
  canWrite,
  isDbReady,
}: {
  initialSuppliers: any[]
  canWrite: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [accountRef, setAccountRef] = useState('')
  const [contactName, setContactName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [paymentTerms, setPaymentTerms] = useState('Net 30')
  const [leadTimeDays, setLeadTimeDays] = useState(7)
  const [notes, setNotes] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const openModal = (supplier: any | null) => {
    setFeedback(null)
    if (!supplier) {
      setEditingId(null)
      setName('')
      setAccountRef('')
      setContactName('')
      setEmail('')
      setPhone('')
      setPaymentTerms('Net 30')
      setLeadTimeDays(7)
      setNotes('')
      setIsActive(true)
    } else {
      setEditingId(supplier.id)
      setName(supplier.name ?? '')
      setAccountRef(supplier.account_ref ?? '')
      setContactName(supplier.contact_name ?? '')
      setEmail(supplier.email ?? '')
      setPhone(supplier.phone ?? '')
      setPaymentTerms(supplier.payment_terms ?? 'Net 30')
      setLeadTimeDays(Number(supplier.lead_time_days ?? 7))
      setNotes(supplier.notes ?? '')
      setIsActive(supplier.is_active !== false)
    }
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)
    const res = await fetch('/api/admin/suppliers', {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(editingId ? { id: editingId } : {}),
        name,
        account_ref: accountRef || null,
        contact_name: contactName || null,
        email: email || '',
        phone: phone || null,
        payment_terms: paymentTerms,
        lead_time_days: Number(leadTimeDays),
        notes: notes || null,
        is_active: isActive,
      }),
    })
    const data = await res.json()
    setSaving(false)
    if (res.ok && data.ok) {
      setModalOpen(false)
      setFeedback({ ok: true, text: `Supplier "${name}" saved.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Failed to save supplier.' })
    }
  }

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
            <Factory size={18} />
          </div>
          <div>
            <h1 className="text-xl text-av-ivory tracking-tight">Suppliers</h1>
            <p className="text-xs text-av-graphite">
              Supplier directory, lead times, payment terms, and SKU associations
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => openModal(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-av-accent text-av-abyss text-xs font-normal"
          >
            <Plus size={14} /> Add Supplier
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
            Awaiting Supabase migration <code className="text-av-ivory">202612210004_inventory_suppliers_po.sql</code>.
          </div>
        ) : initialSuppliers.length === 0 ? (
          <div className="p-5 text-xs text-av-graphite">No suppliers added yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
                <tr>
                  <th className="px-4 py-2.5">Supplier</th>
                  <th className="px-4 py-2.5">Account Ref</th>
                  <th className="px-4 py-2.5">Contact</th>
                  <th className="px-4 py-2.5">Terms</th>
                  <th className="px-4 py-2.5">Lead Time</th>
                  <th className="px-4 py-2.5">Status</th>
                  {canWrite && <th className="px-4 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-pb-border/60">
                {initialSuppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-av-raised/40">
                    <td className="px-4 py-2.5 text-av-ivory">{s.name}</td>
                    <td className="px-4 py-2.5 font-mono text-av-graphite">{s.account_ref ?? '—'}</td>
                    <td className="px-4 py-2.5 text-av-mist">{s.email ?? s.contact_name ?? '—'}</td>
                    <td className="px-4 py-2.5 text-av-mist">{s.payment_terms ?? '—'}</td>
                    <td className="px-4 py-2.5 text-av-mist">{s.lead_time_days} days</td>
                    <td className="px-4 py-2.5">
                      <span className={s.is_active ? 'text-pb-success' : 'text-av-graphite'}>
                        {s.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {canWrite && (
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => openModal(s)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-av-canvas border border-pb-border text-av-mist hover:text-av-ivory"
                        >
                          <Edit3 size={11} /> Edit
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-av-abyss/80 px-4">
          <div className="w-full max-w-lg bg-av-panel border border-pb-border rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-av-ivory">{editingId ? 'Edit Supplier' : 'New Supplier'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-av-mist">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Supplier Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
                <input
                  type="text"
                  placeholder="Account Reference"
                  value={accountRef}
                  onChange={(e) => setAccountRef(e.target.value)}
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Contact Name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
                <input
                  type="text"
                  placeholder="Terms (Net 30)"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Lead Days"
                  value={leadTimeDays}
                  onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                  className="px-3 py-2 rounded bg-av-canvas border border-pb-border text-av-ivory"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Supplier notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2.5 rounded bg-av-canvas border border-pb-border text-av-ivory"
              />
              <label className="flex items-center gap-2 text-av-mist">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Active Supplier</span>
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
                  disabled={saving}
                  className="px-4 py-1.5 rounded bg-av-accent text-av-abyss font-normal"
                >
                  {saving ? 'Saving...' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
