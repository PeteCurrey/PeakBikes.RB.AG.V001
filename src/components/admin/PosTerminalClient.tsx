'use client'

import React, { useRef, useState } from 'react'
import { CreditCard, Radio, RefreshCw } from 'lucide-react'
import { computeOrderVat } from '@/lib/checkout/vat'

export interface TillItem {
  id: string
  name: string
  title: string
  sku: string
  barcode: string | null
  price: number
  /** Null when the product's tax class is not one we know. It cannot be sold until that is fixed. */
  taxRate: number | null
}

export function PosTerminalClient({
  variants,
  initialReaders,
  showVat,
  stripeConfigured,
}: {
  variants: TillItem[]
  initialReaders: any[]
  showVat: boolean
  stripeConfigured: boolean
}) {
  const [readers, setReaders] = useState(initialReaders)
  const [selectedReader, setSelectedReader] = useState(initialReaders[0]?.stripe_reader_id ?? '')
  const [selectedVariant, setSelectedVariant] = useState('')
  const [search, setSearch] = useState('')
  const [sending, setSending] = useState(false)
  // One key per sale, so pressing twice or losing the connection never charges twice
  const saleKey = useRef<string | null>(null)
  const [qty, setQty] = useState(1)
  const [regCode, setRegCode] = useState('')
  const [regLabel, setRegLabel] = useState('Chesterfield Till 1 (S710)')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null)

  const currentVariant = variants.find((v) => v.id === selectedVariant)
  const total = currentVariant ? Math.round(currentVariant.price * 100 * qty) / 100 : 0
  const vat = computeOrderVat([{ grossGbp: total, taxRate: currentVariant?.taxRate ?? 0 }], 0, 0).totalVatGbp
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const found = variants.filter((v) => {
    const all = `${v.name} ${v.title} ${v.sku} ${v.barcode ?? ''}`.toLowerCase()
    return words.every((word) => all.includes(word))
  })
  const choices = found.slice(0, 50)
  const newSale = () => { saleKey.current = null }

  const handleRegisterReader = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setStatusMsg(null)
    const res = await fetch('/api/admin/pos/readers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationCode: regCode, label: regLabel }),
    })
    const data = await res.json()
    if (!res.ok || !data.ok) {
      setError(data.error || 'Reader registration failed.')
      return
    }
    setReaders((prev) => [data.reader, ...prev])
    setSelectedReader(data.reader.stripe_reader_id)
    setRegCode('')
    setStatusMsg(`Registered S710 reader ${data.reader.label}.`)
  }

  const handleStartPosPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setStatusMsg(null)
    if (sending) return
    setSending(true)
    saleKey.current ??= crypto.randomUUID()
    try {
      const res = await fetch('/api/admin/pos/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: saleKey.current,
          readerId: selectedReader,
          items: [{ variantId: selectedVariant, qty }],
        }),
      })
      const data = await res.json()
      // The server has answered, so the next press is a new sale
      newSale()
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not start the payment.')
        return
      }
      if (data.order.status === 'cancelled') {
        setError('That payment did not start and nothing was charged. Press the button again.')
        return
      }
      setActiveOrderId(data.order.id)
      setStatusMsg(
        data.deduplicated
          ? `Order ${data.order.order_number} was already sent to the reader. Check its status before taking another payment.`
          : `Order ${data.order.order_number} sent to the reader. Ask the customer to present their card.`
      )
    } catch {
      setError('No answer from the server. Press the button again: the customer will not be charged twice.')
    } finally {
      setSending(false)
    }
  }

  const handlePollStatus = async () => {
    if (!activeOrderId) return
    const res = await fetch(`/api/admin/pos/checkout?orderId=${activeOrderId}`)
    const data = await res.json()
    if (res.ok && data.ok) {
      setStatusMsg(
        `Order ${data.order.order_number}: ${data.order.status} / payment: ${data.order.payment_status} (Stripe PI: ${data.stripePaymentIntentStatus ?? 'unknown'})`
      )
    }
  }

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-brand">
            Physical Point of Sale · Stripe Reader S710 (SDI)
          </p>
          <h1 className="text-2xl font-normal text-ink mt-1">Peak Bikes Chesterfield POS</h1>
          <p className="text-xs text-muted">
            Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD · GBP
          </p>
        </div>
      </div>

      {!stripeConfigured && (
        <div className="p-4 border border-amber-500/40 bg-amber-500/10 text-amber-800 text-xs rounded-sm">
          Stripe test-mode credentials (<code>STRIPE_SECRET_KEY</code>) are not configured. Reader
          registration and Terminal PaymentIntents are disabled until test keys are supplied.
        </div>
      )}

      {statusMsg && (
        <div className="p-3 border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 text-xs rounded-sm flex items-center justify-between gap-3">
          <span>{statusMsg}</span>
          {activeOrderId && (
            <button
              type="button"
              onClick={handlePollStatus}
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-emerald-400/50 rounded-sm"
            >
              <RefreshCw size={12} />
              <span>Check Status</span>
            </button>
          )}
        </div>
      )}
      {error && (
        <div className="p-3 border border-red-500/40 bg-red-500/10 text-red-700 text-xs rounded-sm">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleStartPosPayment} className="bg-surface border border-line rounded-sm p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-brand">
            <CreditCard size={15} />
            <h2>Take In-Store Payment (S710)</h2>
          </div>

          <div>
            <label className="block text-xs text-body mb-1">S710 Reader</label>
            <select
              value={selectedReader}
              onChange={(e) => setSelectedReader(e.target.value)}
              className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-xs text-ink"
            >
              {readers.length === 0 && <option value="">No registered readers</option>}
              {readers.map((r) => (
                <option key={r.id} value={r.stripe_reader_id}>
                  {r.label} ({r.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="till-search" className="block text-xs text-body mb-1">Find by name, SKU or barcode</label>
            <input
              id="till-search"
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setSelectedVariant(''); newSale() }}
              className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-xs text-ink"
            />
            {found.length > choices.length && (
              <p className="text-xs text-muted mt-1">Showing 50 of {found.length}. Type more to narrow the list.</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="till-item" className="block text-xs text-body mb-1">Item</label>
              <select
                id="till-item"
                value={selectedVariant}
                onChange={(e) => { setSelectedVariant(e.target.value); newSale() }}
                className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-xs text-ink"
              >
                <option value="">{found.length ? 'Choose an item' : 'Nothing on sale matches'}</option>
                {choices.map((v) => (
                  <option key={v.id} value={v.id} disabled={v.taxRate === null}>
                    {v.name} — {v.title} (£{v.price.toFixed(2)}){v.taxRate === null ? ' — needs a tax class' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="till-qty" className="block text-xs text-body mb-1">Qty</label>
              <input
                id="till-qty"
                type="number"
                min={1}
                max={20}
                value={qty}
                onChange={(e) => { setQty(Math.min(20, Math.max(1, Math.floor(Number(e.target.value)) || 1))); newSale() }}
                className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-xs text-ink"
              />
            </div>
          </div>

          <div className="p-3 bg-surface border border-line rounded-sm text-xs space-y-1">
            <div className="flex justify-between text-body">
              <span>To pay</span>
              <span className="text-ink font-semibold">£{total.toFixed(2)}</span>
            </div>
            {showVat && (
              <div className="flex justify-between text-muted">
                <span>Includes VAT of</span>
                <span>£{vat.toFixed(2)}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={sending || !selectedReader || !selectedVariant}
            className="w-full py-2.5 bg-brand text-white text-xs font-semibold uppercase tracking-[0.14em] rounded-sm disabled:opacity-40"
          >
            {sending ? 'Sending…' : 'Send Payment to S710 Reader'}
          </button>
        </form>

        <form onSubmit={handleRegisterReader} className="bg-surface border border-line rounded-sm p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-brand">
            <Radio size={15} />
            <h2>Register Stripe Reader S710</h2>
          </div>
          <div>
            <label className="block text-xs text-body mb-1">Reader Label</label>
            <input
              required
              value={regLabel}
              onChange={(e) => setRegLabel(e.target.value)}
              className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-xs text-ink"
            />
          </div>
          <div>
            <label className="block text-xs text-body mb-1">Pairing / Registration Code</label>
            <input
              required
              value={regCode}
              onChange={(e) => setRegCode(e.target.value)}
              placeholder="e.g. simulated-wpe or reader pairing code"
              className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-xs text-ink"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 border border-line text-ink text-xs uppercase tracking-[0.14em] rounded-sm hover:border-brand"
          >
            Register Reader to Chesterfield Location
          </button>
        </form>
      </div>
    </div>
  )
}
