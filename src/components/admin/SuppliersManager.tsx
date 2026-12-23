'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Factory, Plus, Edit3, CheckCircle2, AlertCircle, X } from 'lucide-react'

const SUPPLIER_COLUMNS = [
  ['barcode', 'Barcode'], ['supplier_sku', 'Supplier code'], ['stock', 'Stock'],
  ['lead_time_days', 'Lead time in days'], ['cost', 'Trade cost'], ['rrp', 'RRP'],
] as const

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
  const [sellsOnline, setSellsOnline] = useState(false)
  const [maxAge, setMaxAge] = useState(24)
  const [columnMap, setColumnMap] = useState<Record<string, string>>({})
  const [stockFor, setStockFor] = useState<any | null>(null)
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
      setSellsOnline(false)
      setMaxAge(24)
      setColumnMap({})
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
      setSellsOnline(Boolean(supplier.sells_online))
      setMaxAge(Number(supplier.stock_max_age_hours ?? 24))
      setColumnMap(supplier.column_map ?? {})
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
        sells_online: sellsOnline,
        stock_max_age_hours: Number(maxAge),
        column_map: Object.fromEntries(Object.entries(columnMap).filter(([, value]) => value.trim())),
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
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
            <Factory size={18} />
          </div>
          <div>
            <h1 className="text-xl text-ink tracking-tight">Suppliers</h1>
            <p className="text-xs text-muted">
              Supplier directory, lead times, payment terms, and SKU associations
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => openModal(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand text-white text-xs font-normal"
          >
            <Plus size={14} /> Add Supplier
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
            Awaiting Supabase migration <code className="text-ink">202612210004_inventory_suppliers_po.sql</code>.
          </div>
        ) : initialSuppliers.length === 0 ? (
          <div className="p-5 text-xs text-muted">No suppliers added yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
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
              <tbody className="divide-y divide-line">
                {initialSuppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-sunken/40">
                    <td className="px-4 py-2.5 text-ink">{s.name}</td>
                    <td className="px-4 py-2.5 font-mono text-muted">{s.account_ref ?? '—'}</td>
                    <td className="px-4 py-2.5 text-body">{s.email ?? s.contact_name ?? '—'}</td>
                    <td className="px-4 py-2.5 text-body">{s.payment_terms ?? '—'}</td>
                    <td className="px-4 py-2.5 text-body">{s.lead_time_days} days</td>
                    <td className="px-4 py-2.5">
                      <span className={s.is_active ? 'text-success' : 'text-muted'}>
                        {s.is_active ? 'Active' : 'Inactive'}
                      </span>
                      <div className="text-muted">{s.sells_online ? 'Sells online' : 'Not sold online'}</div>
                      {s.last_import_at && <div className="text-muted">Stock loaded {new Date(s.last_import_at).toLocaleString('en-GB')}: {s.last_import_status}</div>}
                    </td>
                    {canWrite && (
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => openModal(s)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-page border border-line text-body hover:text-ink"
                        >
                          <Edit3 size={11} /> Edit
                        </button>
                        <button
                          onClick={() => setStockFor(s)}
                          className="ml-2 px-2 py-1 rounded bg-page border border-line text-body hover:text-ink"
                        >
                          Load stock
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

      {stockFor && <StockFileDialog supplier={stockFor} onClose={() => { setStockFor(null); router.refresh() }} />}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-ink">{editingId ? 'Edit Supplier' : 'New Supplier'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-body">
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
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
                <input
                  type="text"
                  placeholder="Account Reference"
                  value={accountRef}
                  onChange={(e) => setAccountRef(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Contact Name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
                <input
                  type="text"
                  placeholder="Terms (Net 30)"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Lead Days"
                  value={leadTimeDays}
                  onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                  className="px-3 py-2 rounded bg-page border border-line text-ink"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Supplier notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2.5 rounded bg-page border border-line text-ink"
              />
              <label className="flex items-center gap-2 text-body">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Active Supplier</span>
              </label>
              <label className="flex items-start gap-2 text-body">
                <input type="checkbox" checked={sellsOnline} onChange={(e) => setSellsOnline(e.target.checked)} />
                <span>We have an open account, and it lets us sell their stock online</span>
              </label>
              <label className="block text-body">
                Stop showing their stock as available after this many hours
                <input type="number" min={1} max={720} value={maxAge} onChange={(e) => setMaxAge(Number(e.target.value))} className="mt-1 block w-24 px-3 py-2 rounded bg-page border border-line text-ink" />
              </label>
              <details className="text-body">
                <summary className="cursor-pointer">Column names in their stock file</summary>
                <p className="py-1 text-muted">Leave blank to let us find the usual names.</p>
                <div className="grid grid-cols-2 gap-2">
                  {SUPPLIER_COLUMNS.map(([key, label]) => (
                    <label key={key}>{label}
                      <input value={columnMap[key] ?? ''} onChange={(e) => setColumnMap((map) => ({ ...map, [key]: e.target.value }))} className="mt-1 block w-full px-3 py-2 rounded bg-page border border-line text-ink" />
                    </label>
                  ))}
                </div>
              </details>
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
                  disabled={saving}
                  className="px-4 py-1.5 rounded bg-brand text-white font-normal"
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

function StockFileDialog({ supplier, onClose }: { supplier: any; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [checkedAt, setCheckedAt] = useState('')
  const [full, setFull] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string; errors?: { row: number; message: string }[] } | null>(null)

  const load = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    setBusy(true)
    const res = await fetch('/api/admin/suppliers/stock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplierId: supplier.id, file: await file.text(), checkedAt: new Date(checkedAt).toISOString(), full }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    setResult(data?.ok
      ? { ok: true, text: `${data.result.matched} matched. ${data.result.unknown} are not products we sell. ${data.result.unclear} matched more than one product and were left alone. ${data.result.gone} no longer listed, so set to none.` }
      : { ok: false, text: data?.error ?? 'The file could not be loaded.', errors: data?.errors })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
      <form onSubmit={load} className="w-full max-w-lg space-y-3 rounded-lg border border-line bg-surface p-5 text-sm shadow-2xl">
        <h2 className="text-base text-ink">Load stock from {supplier.name}</h2>
        <p className="text-body">This updates what the supplier has. It never changes our own stock.</p>
        <label className="block">Stock file (CSV)
          <input type="file" required accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full" />
        </label>
        <label className="block">When did the supplier make this file?
          <input type="datetime-local" required value={checkedAt} onChange={(e) => setCheckedAt(e.target.value)} className="mt-1 block rounded border border-line bg-page px-3 py-2" />
        </label>
        <label className="flex gap-2">
          <input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} />
          This is their full list. Set anything missing from it to none.
        </label>
        {result && (
          <div role="status" className={result.ok ? 'text-success' : 'text-rose-700'}>
            {result.text}
            {result.errors?.map((error, i) => <p key={i}>Row {error.row}: {error.message}</p>)}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded border border-line px-3 py-2">Close</button>
          <button type="submit" disabled={busy} className="rounded bg-brand px-4 py-2 text-white">{busy ? 'Loading…' : 'Load stock'}</button>
        </div>
      </form>
    </div>
  )
}
