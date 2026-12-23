'use client'

import React, { useState } from 'react'
import { MapPin, Truck, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { WORKSHOP_ADDRESS, WORKSHOP_ADDRESS_LINE } from '@/config/facts'
import { mainZone, quoteDelivery, zoneFor, type DeliveryLine, type DeliveryRules } from '@/lib/checkout/delivery'
import type { FittingOffer } from '@/lib/services/fitting'
import { formatServiceDuration, gbp } from '@/lib/services/shared'

/** Offers to fit the part, with the price, the time it takes and the first free slot. */
export function FitOption({ offer, nextSlot, checked, onChange }: { offer: FittingOffer; nextSlot: string | null; checked: boolean; onChange: (fit: boolean) => void }) {
  const { single, pair } = offer
  const time = formatServiceDuration(single)
  return (
    <div className={`rounded border p-4 ${checked ? 'border-brand bg-sage' : 'border-line-strong bg-surface'}`}>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand" />
        <span>
          <span className="flex items-center gap-2 text-base font-medium text-ink"><Wrench size={17} aria-hidden="true" /> Fit it for me, {gbp(single.priceGbp)}{pair ? ` or ${gbp(pair.priceGbp)} for two` : ''}</span>
          <span className="mt-1 block text-base text-body">
            {time ? `Takes ${time} in our Chesterfield workshop. ` : ''}{nextSlot ? `Next free time: ${nextSlot}. ` : ''}You choose the time at checkout and pay for both together.
          </span>
        </span>
      </label>
      <p className="mt-2 pl-8 text-sm text-body">
        Already have the part? <Link href={`/services/workshop-booking?service=${single.slug}`} className="font-medium text-brand underline underline-offset-4">Book the fitting only</Link>
      </p>
    </div>
  )
}

export function DeliveryInfo({ rules, line, canBuy, isBike }: { rules: DeliveryRules | null; line: DeliveryLine; canBuy: boolean; isBike: boolean }) {
  const [text, setText] = useState('')
  const [postcode, setPostcode] = useState<string | null>(null)
  if (!rules) return null
  const zone = postcode === null ? mainZone(rules.zones) : zoneFor(rules.zones, postcode)
  const quote = quoteDelivery(rules, zone, [line])
  const price = (value: number) => (value === 0 ? 'Free' : gbp(value))
  return (
    <div className="space-y-4 border-t border-line pt-5 text-base text-body">
      <div className="flex gap-3">
        <Truck size={20} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p role="status">
            <span className="font-medium text-ink">{quote.available ? `${postcode ? `Delivery to ${postcode.toUpperCase()}` : 'UK mainland delivery'}: ${price(quote.priceGbp)}` : 'Delivery'}</span>
            <span className="block">
              {quote.available === true ? (quote.estimate ? `Usually arrives in ${quote.estimate}.` : 'We email you when it is sent.')
                : postcode === null ? 'We have not set an online delivery price for this yet. Collect it, or ask us.' : quote.reason}
            </span>
          </p>
          <form className="mt-2 flex max-w-xs gap-2" onSubmit={(event) => { event.preventDefault(); setPostcode(text.trim() || null) }}>
            <label htmlFor="pdp-postcode" className="sr-only">Your postcode</label>
            <input id="pdp-postcode" value={text} onChange={(event) => setText(event.target.value)} maxLength={9} autoComplete="postal-code" placeholder="Your postcode" className="field min-w-0 uppercase placeholder:normal-case" />
            <button type="submit" className="btn btn-secondary shrink-0">Check</button>
          </form>
        </div>
      </div>
      {rules.collectionEnabled && canBuy && (
        <div className="flex gap-3">
          <MapPin size={20} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
          <p>
            <span className="font-medium text-ink">Collect from {WORKSHOP_ADDRESS.city}: free</span>
            <span className="block">{isBike && rules.handoverMinutes > 0 ? 'Book a time at checkout, and we set the bike up with you when you collect it.' : `${WORKSHOP_ADDRESS_LINE}. We email you when it is ready.`}</span>
          </p>
        </div>
      )}
    </div>
  )
}

/** One email when a sold-out size or colour can be bought again. */
export function StockAlert({ variants }: { variants: { id: string; title: string }[] }) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? '')
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  if (variants.length === 0) return null
  if (state === 'done') return <p role="status" className="rounded border border-line bg-surface p-4 text-base text-ink">We will email you once if it comes back.</p>

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setState('sending')
    setError(null)
    try {
      const res = await fetch('/api/catalogue/alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ variantId, email: form.get('email'), consent: form.get('consent') === 'on' }) })
      const data = await res.json()
      if (res.ok) return setState('done')
      setError(data.error)
    } catch {
      setError('We could not save that. Please try again.')
    }
    setState('idle')
  }
  return (
    <details className="rounded border border-line bg-surface p-4">
      <summary className="cursor-pointer text-base font-medium text-ink">Tell me when {variants.length === 1 && variants[0].title === '' ? 'it is' : 'a size or colour is'} back</summary>
      <form onSubmit={submit} className="mt-4 space-y-3">
        {variants.length > 1 && (
          <div>
            <label htmlFor="alert-variant" className="field-label">Which one</label>
            <select id="alert-variant" className="field" value={variantId} onChange={(event) => setVariantId(event.target.value)}>
              {variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.title}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="alert-email" className="field-label">Email</label>
          <input id="alert-email" name="email" type="email" required autoComplete="email" className="field" />
        </div>
        <label className="flex items-start gap-3 text-base text-body">
          <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0 accent-brand" />
          Email me once about this item. We then delete my address from this list.
        </label>
        {error && <p role="alert" className="text-base text-red-700">{error}</p>}
        <button type="submit" disabled={state === 'sending'} className="btn btn-secondary">{state === 'sending' ? 'Saving…' : 'Tell me'}</button>
      </form>
    </details>
  )
}
