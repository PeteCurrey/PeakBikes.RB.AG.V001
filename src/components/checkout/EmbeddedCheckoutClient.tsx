'use client'

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { loadStripe } from '@stripe/stripe-js'
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js'
import { SlotPicker } from '@/components/services/SlotPicker'
import { WORKSHOP_ADDRESS, WORKSHOP_ADDRESS_LINE } from '@/config/facts'
import { useCart } from '@/context/CartContext.jsx'
import { isVatRegistered } from '@/config/legal'
import type { DeliveryQuote } from '@/lib/checkout/delivery'
import { formatSlotDay, formatSlotTime, gbp, SERVICE_BIKE_TYPES, type Quote } from '@/lib/services/shared'
import type { FormCustomer } from '@/lib/services/bikes'
import { track } from '@/lib/analytics'
import { trackBrandConversionEvent } from '@/lib/analytics/brand-events'
import { isValidStripePublishableKeyForMode } from '@/lib/payments/stripe-client'

const pk = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || ''
const stripePromise = isValidStripePublishableKeyForMode(pk) ? loadStripe(pk) : null

const ATTEMPT_KEY = 'pb_checkout_attempt'
const newKey = () => crypto.randomUUID()
const subscribeNever = () => () => {}

/** The last attempt, kept for this tab so a reload carries on with the same order. */
function readAttempt(): { key: string; signature: string } | null {
  try {
    return JSON.parse(sessionStorage.getItem(ATTEMPT_KEY) || 'null')
  } catch {
    return null
  }
}
function saveAttempt(attempt: { key: string; signature: string } | null) {
  try {
    if (attempt) sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(attempt))
    else sessionStorage.removeItem(ATTEMPT_KEY)
  } catch {
    // Storage can be blocked. A new order is made instead of resuming.
  }
}

interface BasketQuote {
  key: string
  ok: boolean
  error?: string
  goodsGbp: number
  method: 'delivery' | 'collection'
  collection: boolean
  delivery: DeliveryQuote
  lines: { variantId: string; name: string; title: string; qty: number; unitPriceGbp: number; supply: 'stock' | 'supplier' | null; leadTimeDays: number | null; most: number; isBike: boolean; fit: boolean; spare: number }[]
  visit: null | {
    title: string; minutes: number; from: string | null; quote: Quote | null; handover: boolean; slots: string[]
    packages: { slug: string; name: string; priceGbp: number; bikeTypes: string[]; fitsFree: boolean }[]
  }
}

const EMPTY_ADDRESS = { line1: '', line2: '', city: '', postcode: '' }
const money = (value: number) => `£${value.toFixed(2)}`

function Field({ label, id, ...input }: { label: string; id: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} className="field" {...input} />
    </div>
  )
}

function AddressFields({ prefix, value, onChange }: { prefix: 'shipping' | 'billing'; value: typeof EMPTY_ADDRESS; onChange: (value: typeof EMPTY_ADDRESS) => void }) {
  const set = (name: keyof typeof EMPTY_ADDRESS) => (event: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [name]: event.target.value })
  const auto = (name: string) => `${prefix} ${name}`
  return (
    <div className="space-y-4">
      <Field id={`${prefix}-line1`} label="Address line 1" required autoComplete={auto('address-line1')} value={value.line1} onChange={set('line1')} />
      <Field id={`${prefix}-line2`} label="Address line 2 (optional)" autoComplete={auto('address-line2')} value={value.line2} onChange={set('line2')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${prefix}-city`} label="Town or city" required autoComplete={auto('address-level2')} value={value.city} onChange={set('city')} />
        <Field id={`${prefix}-postcode`} label="UK postcode" required maxLength={9} autoComplete={auto('postal-code')} value={value.postcode} onChange={set('postcode')} />
      </div>
    </div>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded border border-line bg-surface p-5 sm:p-6">
      <h2 className="mb-4 text-xl font-medium">{title}</h2>
      {children}
    </section>
  )
}

export function EmbeddedCheckoutClient({ customer, savedBikes }: FormCustomer) {
  const { cartItems, cartSubtotal } = useCart()
  const [customerName, setCustomerName] = useState(customer?.name ?? '')
  const [customerEmail, setCustomerEmail] = useState(customer?.email ?? '')
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? '')
  const [address, setAddress] = useState(EMPTY_ADDRESS)
  const [billing, setBilling] = useState(EMPTY_ADDRESS)
  const [otherBilling, setOtherBilling] = useState(false)
  const [wantsMethod, setMethod] = useState<'delivery' | 'collection'>('delivery')
  const [discountCode, setDiscountCode] = useState('')
  const [bikeId, setBikeId] = useState(savedBikes[0]?.id ?? '')
  const [bikeType, setBikeType] = useState(savedBikes[0]?.bikeType ?? '')
  const [bikeName, setBikeName] = useState(savedBikes[0]?.name ?? '')
  const [notes, setNotes] = useState('')
  const [packageSlug, setPackageSlug] = useState('')
  const [startsAt, setStartsAt] = useState<string | null>(null)

  const [found, setFound] = useState<BasketQuote | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [orderSummary, setOrderSummary] = useState<any | null>(null)
  // The basket lives in the browser, so the server cannot render it
  const ready = useSyncExternalStore(subscribeNever, () => true, () => false)

  const isEmpty = cartItems.length === 0
  const fitting = cartItems.some((item: any) => item.fit)
  const method = fitting ? 'collection' : wantsMethod
  const items = useMemo(() => cartItems.map((i: any) => ({ variantId: i.variantId, qty: i.quantity, ...(i.fit ? { fit: true } : {}) })), [cartItems])
  const request = JSON.stringify({ items, method, postcode: method === 'delivery' ? address.postcode : '', packageSlug: fitting ? packageSlug || null : null })
  const quoteKey = `${refresh}:${request}`

  useEffect(() => {
    if (isEmpty || clientSecret) return
    const stop = new AbortController()
    const timer = setTimeout(() => {
      fetch('/api/checkout/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: request, signal: stop.signal })
        .then(async (res) => setFound({ ...(await res.json()), key: quoteKey }))
        .catch((err) => { if (err?.name !== 'AbortError') setFound({ key: quoteKey, ok: false, error: 'We could not reach our server. Check your connection and try again.' } as BasketQuote) })
    }, 250)
    return () => { clearTimeout(timer); stop.abort() }
  }, [request, quoteKey, isEmpty, clientSecret])

  // The last good answer stays on screen while the next one loads, so the page does not jump
  const quote = found?.ok ? found : null
  const loading = !isEmpty && found?.key !== quoteKey
  const visit = quote?.visit ?? null
  const slot = startsAt && visit?.slots.includes(startsAt) ? startsAt : null
  const short = quote?.lines.find((line) => !line.supply)
  const labour = fitting ? visit?.quote ?? null : null
  const delivery = method === 'collection' ? 0 : quote?.delivery.available ? quote.delivery.priceGbp : null
  const summary = orderSummary
    ? {
        discount: Number(orderSummary.discount_total_gbp),
        delivery: Number(orderSummary.shipping_total_gbp) as number | null,
        total: Number(orderSummary.total_gbp),
        vat: Number(orderSummary.vat_total_gbp),
      }
    : { discount: 0, delivery, total: (quote?.goodsGbp ?? cartSubtotal) + (labour?.labourGbp ?? 0) + (delivery ?? 0), vat: null }
  const packages = (visit?.packages ?? []).filter((item) => item.bikeTypes.length === 0 || !bikeType || item.bikeTypes.includes(bikeType))

  const editDetails = () => {
    setClientSecret(null)
    setOrderSummary(null)
    setRefresh((n) => n + 1)
  }

  const handleCreateCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!stripePromise) {
      setError('Online payment is not available at the moment.')
      return
    }
    if (visit && visit.slots.length > 0 && !slot) {
      setError('Choose a time to come in.')
      return
    }

    const clean = (value: typeof EMPTY_ADDRESS) => ({ line1: value.line1, line2: value.line2 || undefined, city: value.city, postcode: value.postcode, country: 'GB' })
    const payload = {
      customerName,
      customerEmail,
      customerPhone: customerPhone || undefined,
      discountCode: discountCode || undefined,
      method,
      shippingAddress: method === 'delivery' ? clean(address) : undefined,
      billingAddress: method === 'delivery' && otherBilling ? clean(billing) : undefined,
      visit: visit
        ? {
            startsAt: slot,
            bikeType: fitting ? bikeType : 'New bike',
            bikeId: fitting && bikeId ? bikeId : undefined,
            bikeName: (fitting && bikeName) || undefined,
            notes: notes || undefined,
            packageSlug: fitting && packageSlug ? packageSlug : undefined,
          }
        : undefined,
      items,
    }
    // Same basket and details: resume. Anything changed: new order, replacing the old one.
    const signature = JSON.stringify(payload)
    const last = readAttempt()
    let key = last?.signature === signature ? last.key : newKey()
    let replacesKey = last && last.key !== key ? last.key : undefined

    setSubmitting(true)
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        saveAttempt({ key, signature })
        const res = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, idempotencyKey: key, replacesKey }),
        })
        const data = await res.json()
        if (res.ok && data.ok && data.clientSecret) {
          if (!isValidStripePublishableKeyForMode(pk, data.stripeMode)) {
            setError('Online payment is not available at the moment.')
            return
          }
          setOrderSummary(data.order)
          setClientSecret(data.clientSecret)
          trackBrandConversionEvent('brand_to_checkout', { itemCount: payload.items.length })
          track('begin_checkout', {})
          return
        }
        // The old order is finished with: start one new one without troubling the customer
        if (attempt === 0 && (data.code === 'checkout_expired' || data.code === 'checkout_changed')) {
          replacesKey = data.code === 'checkout_changed' ? key : undefined
          key = newKey()
          continue
        }
        // Remember any order that may still hold stock, so the next try replaces it
        if (data.code === 'already_paid') saveAttempt(null)
        else if (replacesKey) saveAttempt({ key: replacesKey, signature: '' })
        else if (data.code === 'payment_unavailable') saveAttempt({ key, signature: '' })
        // Someone took the time, or stock moved: show what is free now
        if (['slot_taken', 'out_of_stock', 'time_needed'].includes(data.code)) { setStartsAt(null); setRefresh((n) => n + 1) }
        setError(data.error || 'We could not start the checkout. Please try again.')
        return
      }
    } catch {
      setError('We could not reach our server. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!ready) return <div className="min-h-screen bg-page" />

  const blocked = isEmpty || Boolean(short) || found?.ok === false || (method === 'delivery' && quote?.delivery.available === false && quote.delivery.zone !== null)

  return (
    <div className="min-h-screen bg-page">
      <div className="wrap max-w-6xl py-8 lg:py-12">
        <h1 className="title-section mb-7">Checkout</h1>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          <div className="min-w-0 space-y-6 lg:col-span-3">
            {clientSecret && stripePromise ? (
              <div className="space-y-3">
                <button type="button" onClick={editDetails} className="min-h-11 text-base text-ink underline">
                  Change my details
                </button>
                <div className="rounded bg-white p-2">
                  <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
                    <EmbeddedCheckout />
                  </EmbeddedCheckoutProvider>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateCheckout} className="space-y-6">
                <Panel title="Your details">
                  <div className="space-y-4">
                    <Field id="checkout-name" label="Full name" required minLength={2} autoComplete="name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="checkout-email" label="Email address" type="email" required autoComplete="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
                      <Field id="checkout-phone" label={visit ? 'Phone' : 'Phone (optional)'} type="tel" required={Boolean(visit)} minLength={visit ? 7 : undefined} autoComplete="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
                    </div>
                  </div>
                </Panel>

                {fitting ? (
                  <Panel title="Your bike">
                    <p className="mb-4 text-base text-body">Bring your bike to {WORKSHOP_ADDRESS_LINE}. We fit your parts, and you collect everything together.</p>
                    {savedBikes.length > 0 && (
                      <div className="mb-4">
                        <label htmlFor="checkout-bike" className="field-label">Which bike</label>
                        <select id="checkout-bike" className="field" value={bikeId} onChange={(e) => {
                          const bike = savedBikes.find((item) => item.id === e.target.value)
                          setBikeId(e.target.value); setBikeType(bike?.bikeType ?? ''); setBikeName(bike?.name ?? ''); setPackageSlug('')
                        }}>
                          {savedBikes.map((bike) => <option key={bike.id} value={bike.id}>{bike.name}</option>)}
                          <option value="">A different bike</option>
                        </select>
                      </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="checkout-bike-type" className="field-label">Type of bike</label>
                        <select id="checkout-bike-type" required className="field" value={bikeType} onChange={(e) => { setBikeType(e.target.value); setPackageSlug('') }}>
                          <option value="">Choose one</option>
                          {SERVICE_BIKE_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                        </select>
                      </div>
                      <Field id="checkout-bike-name" label="Make and model (optional)" maxLength={160} value={bikeName} onChange={(e) => setBikeName(e.target.value)} />
                    </div>
                    {packages.length > 0 && (
                      <div className="mt-4">
                        <label htmlFor="checkout-package" className="field-label">Add a service (optional)</label>
                        <select id="checkout-package" className="field" value={packageSlug} onChange={(e) => setPackageSlug(e.target.value)}>
                          <option value="">No, just fit my parts</option>
                          {packages.map((item) => <option key={item.slug} value={item.slug}>{item.name}, {gbp(item.priceGbp)}{item.fitsFree ? ' (fits your part free)' : ''}</option>)}
                        </select>
                      </div>
                    )}
                    <div className="mt-4">
                      <label htmlFor="checkout-notes" className="field-label">Anything we should know (optional)</label>
                      <textarea id="checkout-notes" rows={3} maxLength={1000} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </div>
                  </Panel>
                ) : (
                  <Panel title="Delivery or collection">
                    {quote?.collection !== false && (
                      <fieldset className="mb-5 grid gap-3 sm:grid-cols-2">
                        <legend className="sr-only">How would you like to get your order?</legend>
                        {([['delivery', 'Deliver it', 'To a UK address'], ['collection', 'Collect it, free', `From our ${WORKSHOP_ADDRESS.city} workshop`]] as const).map(([value, label, text]) => (
                          <label key={value} className={`flex cursor-pointer gap-3 rounded border p-4 ${method === value ? 'border-brand bg-sage' : 'border-line-strong'}`}>
                            <input type="radio" name="method" value={value} checked={method === value} onChange={() => setMethod(value)} className="mt-1 h-5 w-5 shrink-0 accent-brand" />
                            <span><span className="block text-base font-medium text-ink">{label}</span><span className="block text-base text-body">{text}</span></span>
                          </label>
                        ))}
                      </fieldset>
                    )}
                    {method === 'delivery' ? (
                      <>
                        <AddressFields prefix="shipping" value={address} onChange={setAddress} />
                        {quote?.delivery.available === false && quote.delivery.zone && (
                          <p role="alert" className="mt-4 text-base text-red-700">{quote.delivery.reason} {quote.collection ? 'You can also collect it from our workshop.' : ''}</p>
                        )}
                        <label className="mt-4 flex min-h-[44px] items-center gap-3 text-base text-body">
                          <input type="checkbox" checked={otherBilling} onChange={(e) => setOtherBilling(e.target.checked)} className="h-5 w-5 shrink-0 accent-brand" />
                          My billing address is different
                        </label>
                        {otherBilling && (
                          <fieldset className="mt-2">
                            <legend className="mb-3 text-lg font-medium">Billing address</legend>
                            <AddressFields prefix="billing" value={billing} onChange={setBilling} />
                          </fieldset>
                        )}
                      </>
                    ) : (
                      <p className="text-base text-body">Collect from {WORKSHOP_ADDRESS_LINE}. {visit ? 'Choose a time below.' : 'We email you when it is ready.'}</p>
                    )}
                  </Panel>
                )}

                {visit && (
                  <Panel title={fitting ? 'Choose a time to bring your bike' : 'Choose a time to collect your bike'}>
                    {!fitting && <p className="mb-4 text-base text-body">We set the bike up with you when you collect it.</p>}
                    {visit.slots.length > 0 ? (
                      <SlotPicker slots={visit.slots} value={slot} onChange={setStartsAt} />
                    ) : (
                      <p className="text-base text-body">
                        {visit.from ? 'We have no free times online for this at the moment.' : 'Our supplier has not given us a date for this yet.'} Place your order, and we will contact you to agree a time.
                      </p>
                    )}
                  </Panel>
                )}

                <Panel title="Discount code">
                  <Field id="checkout-code" label="Discount code (optional)" autoComplete="off" value={discountCode} onChange={(e) => setDiscountCode(e.target.value)} />
                </Panel>

                {error && <div role="alert" className="rounded border border-red-500/40 bg-red-500/10 p-4 text-base text-red-700">{error}</div>}
                <button type="submit" disabled={submitting || blocked} className="btn btn-primary min-h-[52px] w-full text-base sm:w-auto">
                  {submitting ? 'Reserving your items…' : 'Continue to payment'}
                </button>
              </form>
            )}
          </div>

          <aside className="h-fit space-y-4 rounded border border-line bg-surface p-5 sm:p-6 lg:sticky lg:top-6 lg:col-span-2">
            <h2 className="text-xl font-medium">Order summary</h2>
            {isEmpty ? (
              <p className="text-base text-body">
                Your basket is empty.{' '}
                <Link href="/shop" className="text-ink underline">Continue shopping</Link>
              </p>
            ) : (
              <>
                {found?.ok === false && <p role="alert" className="text-base text-red-700">{found.error}</p>}
                <ul className="space-y-3 text-base text-body">
                  {cartItems.map((item: any) => {
                    const line = quote?.lines.find((l) => l.variantId === item.variantId)
                    return (
                      <li key={item.variantId} className="flex justify-between gap-3">
                        <span className="text-ink">
                          {item.product.name}
                          {item.product.variants?.length > 1 ? ` (${item.variantTitle})` : ''} × {item.quantity}
                          {line && !line.supply && <span className="block text-sm text-red-700">{line.most > 0 ? `Only ${line.most} available` : 'No longer available'}</span>}
                          {line?.supply === 'supplier' && <span className="block text-sm text-body">{line.leadTimeDays === null ? 'Ordered in for you' : `Ordered in for you, usually ${line.leadTimeDays} ${line.leadTimeDays === 1 ? 'day' : 'days'}`}</span>}
                          {line && line.spare > 0 && <span className="block text-sm text-body">We fit one bike in a visit. {line.spare} to take home.</span>}
                        </span>
                        <span className="tabular-nums">{money((line?.unitPriceGbp ?? Number(item.price)) * item.quantity)}</span>
                      </li>
                    )
                  })}
                  {labour?.lines.map((line) => (
                    <li key={line.slug} className="flex justify-between gap-3">
                      <span className="text-ink">{line.name}{line.note && <span className="block text-sm text-brand-dark">{line.note}</span>}</span>
                      <span className="shrink-0 tabular-nums">
                        {line.priceGbp < line.listPriceGbp && <span className="mr-2 text-muted line-through"><span className="sr-only">Normally </span>{money(line.listPriceGbp)}</span>}
                        {money(line.priceGbp)}
                      </span>
                    </li>
                  ))}
                </ul>
                <dl aria-busy={loading} className="space-y-2 border-t border-line pt-3 text-base text-body">
                  {summary.discount > 0 && (
                    <div className="flex justify-between">
                      <dt>Discount</dt>
                      <dd className="tabular-nums">−{money(summary.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt>
                      {method === 'collection' ? 'Collection' : 'Delivery'}
                      {method === 'delivery' && quote?.delivery.available && quote.delivery.estimate && <span className="block text-sm">Usually {quote.delivery.estimate}</span>}
                    </dt>
                    <dd className="text-right tabular-nums">{summary.delivery === null ? (quote && !quote.delivery.available && quote.delivery.zone ? 'Not available' : 'Enter your postcode') : summary.delivery > 0 ? money(summary.delivery) : 'Free'}</dd>
                  </div>
                  {slot && <div className="flex justify-between gap-4"><dt>Your time</dt><dd className="text-right">{formatSlotDay(slot)}, {formatSlotTime(slot)}</dd></div>}
                  <div className="flex justify-between border-t border-line pt-3 text-lg font-medium text-ink">
                    <dt>{orderSummary ? 'Total' : summary.delivery === null ? 'Total before delivery' : 'Total'}</dt>
                    <dd className="tabular-nums">{money(summary.total)}</dd>
                  </div>
                  {isVatRegistered() && summary.vat !== null && (
                    <div className="flex justify-between">
                      <dt>Includes VAT of</dt>
                      <dd className="tabular-nums">{money(summary.vat)}</dd>
                    </div>
                  )}
                </dl>
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
