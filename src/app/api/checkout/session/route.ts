import { NextResponse } from 'next/server'
import { getStripeServerClient, isStripeCheckoutConfigured } from '@/lib/payments/stripe-client'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get('session_id')?.trim()
  if (!sessionId) {
    return NextResponse.json({ ok: false, error: 'Missing session_id.' }, { status: 400 })
  }

  const stripeEnv = isStripeCheckoutConfigured()
  if (!stripeEnv.configured) {
    return NextResponse.json(
      { ok: false, error: stripeEnv.reason || 'Stripe checkout credentials are not configured.' },
      { status: 503 }
    )
  }

  const stripe = getStripeServerClient()
  const db = createSupabaseServiceClient()
  if (!stripe || !db) {
    return NextResponse.json({ ok: false, error: 'Service unavailable.' }, { status: 503 })
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    const orderId = session.metadata?.order_id || session.client_reference_id

    let order: any = null
    if (orderId) {
      const { data } = await db
        .from('orders')
        .select('id, order_number, status, payment_status, total_gbp, vat_total_gbp, subtotal_gbp, shipping_total_gbp, discount_total_gbp')
        .eq('id', orderId)
        .maybeSingle()
      order = data
    }

    return NextResponse.json(
      {
        ok: true,
        sessionStatus: session.status,
        paymentStatus: session.payment_status,
        customerEmail: session.customer_details?.email ?? null,
        order,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to verify checkout session.' },
      { status: 400 }
    )
  }
}
