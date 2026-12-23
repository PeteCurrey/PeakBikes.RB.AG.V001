import crypto from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type Stripe from 'stripe'
import { buildOrderCheckoutLineItems } from '@/lib/payments/stripe-client'

/** Stripe's shortest session is 30 minutes. The stock hold outlasts it so nobody pays for released stock. */
export const SESSION_MINUTES = 31
export const HOLD_GRACE_MINUTES = 5

export const ORDER_COLUMNS =
  'id, order_number, status, payment_status, customer_email, subtotal_gbp, discount_total_gbp, shipping_total_gbp, vat_total_gbp, total_gbp, reservation_expires_at, stripe_checkout_session_id, checkout_fingerprint'

export function holdExpiry(now = Date.now()): string {
  return new Date(now + (SESSION_MINUTES + HOLD_GRACE_MINUTES) * 60_000).toISOString()
}

export function checkoutFingerprint(input: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(input)).digest('hex')
}

/** The order fields a browser may see. */
export function publicOrder(order: any) {
  const { customer_email: _email, stripe_checkout_session_id: _session, checkout_fingerprint: _print, ...rest } = order
  return rest
}

export async function cancelUnpaidOrder(db: SupabaseClient, orderId: string, reason: string): Promise<boolean> {
  const { data, error } = await db.rpc('cancel_unpaid_order', { p_order_id: orderId, p_reason: reason })
  if (error) throw new Error(`cancel_unpaid_order: ${error.message}`)
  return Boolean(data)
}

/** Opens the Stripe session for an order awaiting payment. Throws on any failure. */
export async function openCheckoutSession(
  db: SupabaseClient,
  stripe: Stripe,
  order: any,
  returnPath = '/checkout/return?session_id={CHECKOUT_SESSION_ID}'
): Promise<{ id: string; clientSecret: string }> {
  const { data: items, error: itemsError } = await db
    .from('order_items')
    .select('product_name, variant_title, qty_ordered, line_total_gbp')
    .eq('order_id', order.id)
  if (itemsError || !items?.length) throw new Error('Order has no lines.')

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3000'
  const metadata = { order_id: order.id, order_number: order.order_number, channel: 'online' }
  const expiresAt =
    Math.floor(new Date(order.reservation_expires_at).getTime() / 1000) - HOLD_GRACE_MINUTES * 60

  const session = await stripe.checkout.sessions.create(
    {
      ui_mode: 'embedded_page',
      mode: 'payment',
      customer_email: order.customer_email,
      client_reference_id: order.id,
      line_items: buildOrderCheckoutLineItems({
        orderNumber: order.order_number,
        totalGbp: Number(order.total_gbp),
        subtotalGbp: Number(order.subtotal_gbp),
        shippingTotalGbp: Number(order.shipping_total_gbp),
        discountTotalGbp: Number(order.discount_total_gbp),
        items: items.map((i) => ({ ...i, line_total_gbp: Number(i.line_total_gbp) })),
      }),
      expires_at: expiresAt,
      return_url: `${siteUrl}${returnPath}`,
      metadata,
      payment_intent_data: { metadata },
    },
    { idempotencyKey: `pk-checkout-${order.id}` }
  )
  if (!session.client_secret) throw new Error('Stripe returned no client secret.')

  const { error } = await db
    .from('orders')
    .update({ stripe_checkout_session_id: session.id })
    .eq('id', order.id)
  if (error) {
    await stripe.checkout.sessions.expire(session.id).catch(() => null)
    throw new Error(`Could not save session: ${error.message}`)
  }
  return { id: session.id, clientSecret: session.client_secret }
}
