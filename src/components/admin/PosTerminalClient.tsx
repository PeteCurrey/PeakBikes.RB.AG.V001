'use client'

import React, { useState } from 'react'
import { CreditCard, Radio, RefreshCw } from 'lucide-react'
import { VatToggle } from '@/components/pricing/VatToggle'
import { formatVatDisplayPrice } from '@/lib/pricing/vat'

export function PosTerminalClient({
  variants,
  initialReaders,
  stripeConfigured,
}: {
  variants: any[]
  initialReaders: any[]
  stripeConfigured: boolean
}) {
  const [vatMode, setVatMode] = useState<'inc_vat' | 'exc_vat'>('inc_vat')
  const [readers, setReaders] = useState(initialReaders)
  const [selectedReader, setSelectedReader] = useState(initialReaders[0]?.stripe_reader_id ?? '')
  const [selectedVariant, setSelectedVariant] = useState(variants[0]?.id ?? '')
  const [qty, setQty] = useState(1)
  const [regCode, setRegCode] = useState('')
  const [regLabel, setRegLabel] = useState('Chesterfield Till 1 (S710)')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null)

  const currentVariant = variants.find((v) => v.id === selectedVariant)
  const rawGross = currentVariant ? Number(currentVariant.price_gbp) * qty : 0
  const formatted = formatVatDisplayPrice({ grossGbp: rawGross, vatRate: 0.2, mode: vatMode })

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
    const res = await fetch('/api/admin/pos/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotencyKey: `pos-${Date.now()}`,
        readerId: selectedReader,
        items: [{ variantId: selectedVariant, qty }],
      }),
    })
    const data = await res.json()
    if (!res.ok || !data.ok) {
      setError(data.error || 'Could not initiate POS payment.')
      return
    }
    setActiveOrderId(data.order.id)
    setStatusMsg(
      `Order ${data.order.order_number} sent to reader (${data.readerActionStatus}). Present card on S710.`
    )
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
        <VatToggle mode={vatMode} onChange={setVatMode} canToggle />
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

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs text-body mb-1">Product Variant</label>
              <select
                value={selectedVariant}
                onChange={(e) => setSelectedVariant(e.target.value)}
                className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-xs text-ink"
              >
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.products?.name} — {v.title} (£{Number(v.price_gbp).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-body mb-1">Qty</label>
              <input
                type="number"
                min={1}
                max={20}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-xs text-ink"
              />
            </div>
          </div>

          <div className="p-3 bg-surface border border-line rounded-sm text-xs space-y-1">
            <div className="flex justify-between text-body">
              <span>Displayed ({formatted.label})</span>
              <span className="text-ink font-medium">£{formatted.displayGbp.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Authoritative Stripe Charge (inc. £{formatted.breakdown.vatGbp.toFixed(2)} VAT)</span>
              <span className="text-brand font-semibold">£{formatted.breakdown.grossGbp.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={!selectedReader || !selectedVariant}
            className="w-full py-2.5 bg-brand text-white text-xs font-semibold uppercase tracking-[0.14em] rounded-sm disabled:opacity-40"
          >
            Send Payment to S710 Reader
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
