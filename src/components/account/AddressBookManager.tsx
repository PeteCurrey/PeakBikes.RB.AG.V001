'use client'

import React, { useState } from 'react'
import { AlertCircle, Edit3, MapPin, Plus, Trash2 } from 'lucide-react'

interface AddressRow {
  id: string
  label: string | null
  recipient_name: string
  phone: string | null
  line1: string
  line2: string | null
  city: string
  county: string | null
  postcode: string
  country: string
  is_default_shipping: boolean
  is_default_billing: boolean
}

const EMPTY_FORM = {
  id: '',
  label: '',
  recipientName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  county: '',
  postcode: '',
  country: 'GB',
  isDefaultShipping: false,
  isDefaultBilling: false,
}

export function AddressBookManager({ initialAddresses }: { initialAddresses: AddressRow[] }) {
  const [addresses, setAddresses] = useState<AddressRow[]>(initialAddresses)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const openNew = () => {
    setForm(EMPTY_FORM)
    setError(null)
    setEditing(true)
  }

  const openEdit = (addr: AddressRow) => {
    setForm({
      id: addr.id,
      label: addr.label ?? '',
      recipientName: addr.recipient_name,
      phone: addr.phone ?? '',
      line1: addr.line1,
      line2: addr.line2 ?? '',
      city: addr.city,
      county: addr.county ?? '',
      postcode: addr.postcode,
      country: addr.country,
      isDefaultShipping: addr.is_default_shipping,
      isDefaultBilling: addr.is_default_billing,
    })
    setError(null)
    setEditing(true)
  }

  const refreshAddresses = async () => {
    const res = await fetch('/api/account/addresses')
    const data = await res.json()
    if (res.ok && data.addresses) {
      setAddresses(data.addresses)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaving(true)

    const isUpdate = Boolean(form.id)
    const res = await fetch('/api/account/addresses', {
      method: isUpdate ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    setSaving(false)

    if (!res.ok) {
      setError(data.error || 'Unable to save address.')
      return
    }

    await refreshAddresses()
    setEditing(false)
  }

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openNew}
          className="h-10 px-4 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] inline-flex items-center gap-2 hover:bg-pb-orange-bright transition-colors"
        >
          <Plus size={14} />
          <span>Add Address</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-av-panel border border-av-accent/40 rounded-sm p-6 space-y-4">
          <div className="text-xs uppercase tracking-[0.14em] text-av-ivory pb-2 border-b border-pb-border">
            {form.id ? 'Edit Address' : 'New Address'}
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-sm bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Label (optional)</label>
              <input type="text" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Home / Work" className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Recipient Name</label>
              <input type="text" required value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Address Line 1</label>
              <input type="text" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">Address Line 2 (optional)</label>
              <input type="text" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">City / Town</label>
              <input type="text" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1.5">UK Postcode</label>
              <input type="text" required value={form.postcode} onChange={(e) => setForm({ ...form, postcode: e.target.value })} placeholder="SW1A 1AA" className="w-full px-3.5 py-2.5 rounded-sm bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent" />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2 text-xs text-av-mist">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isDefaultShipping} onChange={(e) => setForm({ ...form, isDefaultShipping: e.target.checked })} />
              <span>Default delivery address</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isDefaultBilling} onChange={(e) => setForm({ ...form, isDefaultBilling: e.target.checked })} />
              <span>Default billing address</span>
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={saving} className="h-9 px-5 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em]">
              {saving ? 'Saving...' : 'Save Address'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="h-9 px-4 rounded-sm border border-pb-border text-xs text-av-mist hover:text-av-ivory">
              Cancel
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="bg-av-panel border border-pb-border rounded-sm p-10 text-center space-y-2">
          <MapPin size={22} className="mx-auto text-av-graphite" />
          <div className="text-base font-light text-av-ivory">No saved addresses</div>
          <p className="text-xs text-av-mist">Add a delivery or billing address for faster checkout.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div key={addr.id} className="bg-av-panel border border-pb-border rounded-sm p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-av-ivory font-normal">{addr.label || addr.recipient_name}</span>
                  {addr.is_default_shipping && (
                    <span className="px-2 py-0.5 rounded-sm bg-av-accent/15 border border-av-accent/40 text-[10px] uppercase tracking-[0.1em] text-av-accent">
                      Default Delivery
                    </span>
                  )}
                  {addr.is_default_billing && (
                    <span className="px-2 py-0.5 rounded-sm bg-av-raised border border-pb-border text-[10px] uppercase tracking-[0.1em] text-av-mist">
                      Default Billing
                    </span>
                  )}
                </div>
                <div className="text-xs text-av-mist space-y-0.5">
                  <div>{addr.recipient_name}</div>
                  <div>{addr.line1}</div>
                  {addr.line2 && <div>{addr.line2}</div>}
                  <div>{addr.city}, {addr.postcode}</div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-pb-border text-xs">
                <button type="button" onClick={() => openEdit(addr)} className="inline-flex items-center gap-1 text-av-mist hover:text-av-ivory">
                  <Edit3 size={13} />
                  <span>Edit</span>
                </button>
                <button type="button" onClick={() => handleDelete(addr.id)} className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200">
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
