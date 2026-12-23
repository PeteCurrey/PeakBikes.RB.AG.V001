'use client'

import React, { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CartProvider, useCart } from '@/context/CartContext.jsx'
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react'

function CheckoutReturnContent() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const { clearCart } = useCart()
  const [state, setState] = useState<{
    loading: boolean
    ok?: boolean
    paymentStatus?: string
    sessionStatus?: string
    order?: any
    error?: string
  }>({ loading: Boolean(sessionId), ok: false, error: sessionId ? undefined : 'Missing Stripe session_id.' })

  useEffect(() => {
    if (!sessionId) return
    fetch(`/api/checkout/session?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then((data) => {
        setState({
          loading: false,
          ok: Boolean(data.ok),
          paymentStatus: data.paymentStatus,
          sessionStatus: data.sessionStatus,
          order: data.order,
          error: data.error,
        })
      })
      .catch(() => setState({ loading: false, ok: false, error: 'Unable to verify payment status.' }))
  }, [sessionId])

  const isPaid = Boolean(state.ok && state.paymentStatus === 'paid')
  useEffect(() => {
    if (!isPaid) return
    clearCart()
    try {
      sessionStorage.removeItem('pb_checkout_attempt')
    } catch {
      // Storage can be blocked
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clearCart is new on every render
  }, [isPaid])

  if (state.loading) {
    return (
      <div className="p-8 bg-av-panel border border-pb-border rounded-sm text-center text-sm text-av-mist">
        <Clock className="mx-auto mb-3 text-av-accent" size={28} />
        Verifying your payment with Stripe...
      </div>
    )
  }

  return (
    <div className="p-8 bg-av-panel border border-pb-border rounded-sm space-y-4">
      {isPaid ? (
        <>
          <div className="flex items-center gap-2 text-emerald-300 text-lg font-medium">
            <CheckCircle2 size={22} />
            <span>Payment Confirmed</span>
          </div>
          <p className="text-sm text-av-mist">
            Thank you for your order{state.order?.order_number ? ` (${state.order.order_number})` : ''}.
            We will email your confirmation shortly.
          </p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 text-amber-300 text-lg font-medium">
            <AlertCircle size={22} />
            <span>Payment Not Confirmed Yet</span>
          </div>
          <p className="text-sm text-av-mist">
            {state.error ||
              `Stripe session status: ${state.sessionStatus ?? 'unknown'} (payment: ${state.paymentStatus ?? 'unpaid'}).`}
          </p>
        </>
      )}
      <div className="pt-2 flex flex-wrap gap-3">
        <Link
          href="/account/orders"
          className="px-4 py-2 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
        >
          View My Orders
        </Link>
        <Link
          href="/bikes"
          className="px-4 py-2 border border-pb-border text-xs uppercase tracking-[0.14em] text-av-ivory rounded-sm"
        >
          Return to Store
        </Link>
      </div>
    </div>
  )
}

export default function CheckoutReturnPage() {
  return (
    <div className="min-h-screen bg-av-canvas text-av-ivory py-16 px-4">
      <div className="max-w-xl mx-auto">
        <Suspense fallback={<div className="text-sm text-av-mist">Loading...</div>}>
          <CartProvider>
            <CheckoutReturnContent />
          </CartProvider>
        </Suspense>
      </div>
    </div>
  )
}
