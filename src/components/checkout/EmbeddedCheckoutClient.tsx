'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { loadStripe } from '@stripe/stripe-js'
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js'
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react'
import { useCart } from '@/context/CartContext.jsx'
import { computeVatBreakdownFromGross } from '@/lib/pricing/vat'
import { trackBrandConversionEvent } from '@/lib/analytics/brand-events'
import { resolveProductVariant } from '@/lib/storefront/cart-utils'
import { isValidStripePublishableKeyForMode } from '@/lib/payments/stripe-client'

const pk = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || ''
const stripePromise = isValidStripePublishableKeyForMode(pk) ? loadStripe(pk) : null

export function EmbeddedCheckoutClient() {
  const { cartItems, cartSubtotal, freeShippingUnlocked } = useCart()
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [line1, setLine1] = useState('')
  const [city, setCity] = useState('')
  const [postcode, setPostcode] = useState('')
  const [discountCode, setDiscountCode] = useState('')

  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `pk-${Date.now()}-${Math.random().toString(36).slice(2)}`
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [orderSummary, setOrderSummary] = useState<any | null>(null)
  const [stripeMissingMsg, setStripeMissingMsg] = useState<string | null>(null)

  const shippingEst = freeShippingUnlocked ? 0 : 4.99
  const estGross = Math.round((cartSubtotal + shippingEst) * 100) / 100
  const estVat = useMemo(() => computeVatBreakdownFromGross(estGross, 0.2), [estGross])

  const handleCreateCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setStripeMissingMsg(null)

    const items = cartItems
      .map((i: any) => {
        const variantId =
          i.variantId ||
          i.product?.variantId ||
          resolveProductVariant(i.product, i.size).variantId
        return {
          variantId,
          qty: i.quantity,
        }
      })
      .filter((i: any) => Boolean(i.variantId))

    if (items.length === 0) {
      setError(
        'Your basket items do not have active database variant IDs yet. Add a published product from the catalogue.'
      )
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          customerName,
          customerEmail,
          customerPhone: customerPhone || undefined,
          discountCode: discountCode || undefined,
          shippingAddress: {
            line1,
            city,
            postcode,
            country: 'GB',
          },
          items,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not initialise checkout.')
        return
      }
      setOrderSummary(data.order)
      trackBrandConversionEvent('brand_to_checkout', {
        itemCount: items.length,
      })
      if (data.clientSecret && stripePromise && isValidStripePublishableKeyForMode(pk, data.stripeMode)) {
        setClientSecret(data.clientSecret)
      } else {
        setStripeMissingMsg(
          `Order ${data.order.order_number} reserved (£${Number(data.order.total_gbp).toFixed(2)}), but Stripe Embedded Checkout is not yet enabled for this environment (${data.stripeMode || 'unconfigured'}).`
        )
      }
    } catch {
      setError('Network error while starting checkout.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-av-canvas text-av-ivory py-10 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between border-b border-pb-border pb-5">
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
            <span>GBP · VAT Inclusive</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3 space-y-6">
            {clientSecret && stripePromise ? (
              <div className="bg-white rounded-sm p-2">
                <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
                  <EmbeddedCheckout />
                </EmbeddedCheckoutProvider>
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
                  <div className="p-3 border border-red-500/40 bg-red-500/10 text-red-200 text-xs rounded-sm">
                    {error}
                  </div>
                )}
                {stripeMissingMsg && (
                  <div className="p-3 border border-amber-500/40 bg-amber-500/10 text-amber-200 text-xs rounded-sm">
                    {stripeMissingMsg}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      Full Name *
                    </label>
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                    Address Line 1 *
                  </label>
                  <input
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                  />
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      City *
                    </label>
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      UK Postcode *
                    </label>
                    <input
                      required
                      value={postcode}
                      onChange={(e) => setPostcode(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-av-mist mb-1">
                    Discount Code (Optional)
                  </label>
                  <input
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value)}
                    className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-sm text-av-ivory"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || cartItems.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.14em] rounded-sm disabled:opacity-50"
                >
                  <ShieldCheck size={15} />
                  <span>{submitting ? 'Reserving Order...' : 'Continue to Payment'}</span>
                </button>
              </form>
            )}
          </div>

          <aside className="lg:col-span-2 bg-av-panel border border-pb-border rounded-sm p-6 space-y-4 h-fit">
            <h2 className="text-xs uppercase tracking-[0.16em] text-av-accent">Order Summary</h2>
            <div className="space-y-2 text-xs text-av-mist">
              {cartItems.map((item: any) => (
                <div key={`${item.product.id}-${item.size}`} className="flex justify-between gap-2">
                  <span className="text-av-ivory truncate">
                    {item.product.name} × {item.quantity}
                  </span>
                  <span>£{(item.product.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-pb-border space-y-1.5 text-xs">
              <div className="flex justify-between text-av-mist">
                <span>Net Subtotal (ex. VAT)</span>
                <span>
                  £
                  {orderSummary
                    ? computeVatBreakdownFromGross(Number(orderSummary.total_gbp), 0.2).netGbp.toFixed(2)
                    : estVat.netGbp.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-av-mist">
                <span>UK VAT (20% standard est.)</span>
                <span>
                  £
                  {orderSummary
                    ? Number(orderSummary.vat_total_gbp).toFixed(2)
                    : estVat.vatGbp.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-av-ivory text-base font-medium pt-2 border-t border-pb-border">
                <span>Total (inc. VAT)</span>
                <span>
                  £{orderSummary ? Number(orderSummary.total_gbp).toFixed(2) : estGross.toFixed(2)}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
