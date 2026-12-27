'use client'

import React, { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { track } from '@/lib/analytics'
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
    const order = state.order
    if (order?.order_number) {
      try {
        // Once per order, however often the page is reloaded
        if (sessionStorage.getItem('pb_purchase_sent') !== order.order_number) {
          sessionStorage.setItem('pb_purchase_sent', order.order_number)
          track('purchase', { transaction_id: order.order_number, value: Number(order.total_gbp) })
        }
      } catch {
        // Storage can be blocked
      }
    }
    try {
      sessionStorage.removeItem('pb_checkout_attempt')
    } catch {
      // Storage can be blocked
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clearCart is new on every render
  }, [isPaid])

  if (state.loading) {
    return (
      <div className="p-8 bg-surface border border-line rounded-sm text-center text-sm text-body">
        <Clock className="mx-auto mb-3 text-brand" size={28} />
        Checking your payment…
      </div>
    )
  }

  return (
    <div className="p-8 bg-surface border border-line rounded-sm space-y-4">
      {isPaid ? (
        <>
          <div className="flex items-center gap-2 text-emerald-700 text-lg font-medium">
            <CheckCircle2 size={22} />
            <span>Payment confirmed</span>
          </div>
          <p className="text-sm text-body">
            Thank you for your order{state.order?.order_number ? ` (${state.order.order_number})` : ''}.
            We will email your confirmation shortly, with the details of any workshop visit.
          </p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 text-amber-800 text-lg font-medium">
            <AlertCircle size={22} />
            <span>Payment not confirmed yet</span>
          </div>
          <p className="text-sm text-body">
            {state.error ||
              `Stripe session status: ${state.sessionStatus ?? 'unknown'} (payment: ${state.paymentStatus ?? 'unpaid'}).`}
          </p>
        </>
      )}
      <div className="pt-2 flex flex-wrap gap-3">
        <Link
          href="/account/orders"
          className="btn btn-primary"
        >
          See my orders
        </Link>
        <Link
          href="/bikes"
          className="btn btn-secondary"
        >
          Back to the shop
        </Link>
      </div>
    </div>
  )
}

export default function CheckoutReturnPage() {
  return (
    <div className="min-h-screen bg-page px-5 py-12">
      <div className="max-w-xl mx-auto">
        <h1 className="title-section mb-6">Your order</h1>
        <Suspense fallback={<div className="text-sm text-body">Loading...</div>}>
          <CartProvider>
            <CheckoutReturnContent />
          </CartProvider>
        </Suspense>
      </div>
    </div>
  )
}
