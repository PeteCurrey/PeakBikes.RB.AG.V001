'use client'

import React, { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { loadStripe } from '@stripe/stripe-js'
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js'
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react'
import { useCart } from '@/context/CartContext.jsx'
import { isVatRegistered } from '@/config/legal'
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

export function EmbeddedCheckoutClient() {
  const { cartItems, cartSubtotal, freeShippingUnlocked } = useCart()
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [line1, setLine1] = useState('')
  const [city, setCity] = useState('')
  const [postcode, setPostcode] = useState('')
  const [discountCode, setDiscountCode] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [orderSummary, setOrderSummary] = useState<any | null>(null)
  // The basket lives in the browser, so the server cannot render it
  const ready = useSyncExternalStore(subscribeNever, () => true, () => false)

  const isEmpty = cartItems.length === 0
  const deliveryEst = isEmpty || freeShippingUnlocked ? 0 : 4.99
  const summary = orderSummary
    ? {
        discount: Number(orderSummary.discount_total_gbp),
        delivery: Number(orderSummary.shipping_total_gbp),
        total: Number(orderSummary.total_gbp),
        vat: Number(orderSummary.vat_total_gbp),
      }
    : { discount: 0, delivery: deliveryEst, total: cartSubtotal + deliveryEst, vat: null }

  const editDetails = () => {
    setClientSecret(null)
    setOrderSummary(null)
  }

  const handleCreateCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!stripePromise) {
      setError('Online payment is not available at the moment.')
      return
    }

    const payload = {
      customerName,
      customerEmail,
      customerPhone: customerPhone || undefined,
      discountCode: discountCode || undefined,
      shippingAddress: { line1, city, postcode, country: 'GB' },
      items: cartItems.map((i: any) => ({ variantId: i.variantId, qty: i.quantity })),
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
        setError(data.error || 'We could not start the checkout. Please try again.')
        return
      }
    } catch {
      setError('We could not reach our server. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!ready) return <div className="min-h-screen bg-av-canvas" />

  return (
    <div className="min-h-screen bg-av-canvas text-av-ivory py-10 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center flex-wrap justify-between gap-x-4 gap-y-2 border-b border-pb-border pb-5">
          <div>
            <Link
              href="/bikes"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-av-mist hover:text-av-ivory"
            >
              <ArrowLeft size={14} />
              <span>Continue Shopping</span>
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl text-av-ivory mt-2">
              Secure Checkout
            </h1>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-av-mist">
            <Lock size={14} className="text-av-accent" />
            <span>Prices in pounds sterling</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3 space-y-6">
            {clientSecret && stripePromise ? (
              <div className="space-y-3">
              <button type="button" onClick={editDetails} className="min-h-11 text-sm text-av-ivory underline">
                Change my details
              </button>
              <div className="bg-white rounded-sm p-2">
                <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
                  <EmbeddedCheckout />
                </EmbeddedCheckoutProvider>
              </div>
              </div>
            ) : (
              <form
                onSubmit={handleCreateCheckout}
                className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-4"
              >
                <h2 className="text-xs uppercase tracking-[0.16em] text-av-accent">
                  Delivery &amp; Contact Details
                </h2>
                {error && (
                  <div role="alert" className="p-3 border border-red-500/40 bg-red-500/10 text-red-200 text-sm rounded-sm">
                    {error}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="checkout-1" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      Full Name *
                    </label>
                    <input
                      id="checkout-1"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-2" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      Email Address *
                    </label>
                    <input
                      id="checkout-2"
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="checkout-3" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                    Address Line 1 *
                  </label>
                  <input
                      id="checkout-3"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                  />
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="checkout-4" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      City *
                    </label>
                    <input
                      id="checkout-4"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-5" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      UK Postcode *
                    </label>
                    <input
                      id="checkout-5"
                      required
                      value={postcode}
                      onChange={(e) => setPostcode(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-6" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      id="checkout-6"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="checkout-7" className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                    Discount Code (Optional)
                  </label>
                  <input
                      id="checkout-7"
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value)}
                    className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || isEmpty}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.14em] rounded-sm disabled:opacity-50"
                >
                  <ShieldCheck size={15} />
                  <span>{submitting ? 'Reserving your items...' : 'Continue to payment'}</span>
                </button>
              </form>
            )}
          </div>

          <aside className="lg:col-span-2 bg-av-panel border border-pb-border rounded-sm p-6 space-y-4 h-fit">
            <h2 className="text-sm font-medium text-av-ivory">Order summary</h2>
            {isEmpty ? (
              <p className="text-sm text-av-mist">
                Your basket is empty.{' '}
                <Link href="/bikes" className="text-av-ivory underline">Continue shopping</Link>
              </p>
            ) : (
              <>
                <ul className="space-y-2 text-sm text-av-mist">
                  {cartItems.map((item: any) => (
                    <li key={item.variantId} className="flex justify-between gap-3">
                      <span className="text-av-ivory">
                        {item.product.name}
                        {item.product.variants?.length > 1 ? ` (${item.variantTitle})` : ''} × {item.quantity}
                      </span>
                      <span className="tabular-nums">£{(Number(item.price) * item.quantity).toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="space-y-2 border-t border-pb-border pt-3 text-sm text-av-mist">
                  {summary.discount > 0 && (
                    <div className="flex justify-between">
                      <dt>Discount</dt>
                      <dd className="tabular-nums">−£{summary.discount.toFixed(2)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt>{orderSummary ? 'Delivery' : 'Delivery (estimated)'}</dt>
                    <dd className="tabular-nums">{summary.delivery > 0 ? `£${summary.delivery.toFixed(2)}` : 'Free'}</dd>
                  </div>
                  <div className="flex justify-between border-t border-pb-border pt-3 text-base font-medium text-av-ivory">
                    <dt>{orderSummary ? 'Total' : 'Estimated total'}</dt>
                    <dd className="tabular-nums">£{summary.total.toFixed(2)}</dd>
                  </div>
                  {isVatRegistered() && summary.vat !== null && (
                    <div className="flex justify-between">
                      <dt>Includes VAT of</dt>
                      <dd className="tabular-nums">£{summary.vat.toFixed(2)}</dd>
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
