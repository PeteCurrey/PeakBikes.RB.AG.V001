import Stripe from 'stripe'
import { computeSubscriptionVatBreakdown } from '@/lib/customer/entitlement-rules'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { constructStripeSubscriptionEvent } from '@/lib/payments/stripe-subscription-verify'

export { constructStripeSubscriptionEvent }

const GRACE_PERIOD_DAYS = 3

let cachedStripe: Stripe | null = null

export function isStripeBillingConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY?.trim()
  return Boolean(key && key.startsWith('sk_test_'))
}

export function getStripeBillingClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim()
  if (!key) return null
  if (key.startsWith('sk_live_') || key.startsWith('rk_live_')) {
    throw new Error('Live Stripe keys are strictly prohibited in sandbox/staging mode.')
  }
  if (!cachedStripe) {
    cachedStripe = new Stripe(key)
  }
  return cachedStripe
}

export function mapStripeSubscriptionStatus(
  status: string
): 'incomplete' | 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid' | 'expired' {
  switch (status) {
    case 'trialing':
      return 'trialing'
    case 'active':
      return 'active'
    case 'past_due':
      return 'past_due'
    case 'canceled':
      return 'canceled'
    case 'unpaid':
      return 'unpaid'
    case 'incomplete_expired':
      return 'expired'
    default:
      return 'incomplete'
  }
}

export async function processStripeSubscriptionEvent(
  event: Stripe.Event
): Promise<{ ok: boolean; deduplicated?: boolean; ignored?: boolean; error?: string }> {
  const db = createSupabaseServiceClient()
  if (!db) {
    return { ok: false, error: 'Supabase not configured.' }
  }

  const { data: existingEvent } = await db
    .from('subscription_events')
    .select('id')
    .eq('stripe_event_id', event.id)
    .maybeSingle()

  if (existingEvent) {
    await db.from('webhook_events').upsert(
      {
        provider: 'stripe',
        event_id: event.id,
        event_type: event.type,
        signature_verified: true,
        status: 'duplicate',
        processed_at: new Date().toISOString(),
      },
      { onConflict: 'provider,event_id' }
    )
    return { ok: true, deduplicated: true }
  }

  await db.from('webhook_events').upsert(
    {
      provider: 'stripe',
      event_id: event.id,
      event_type: event.type,
      signature_verified: true,
      status: 'received',
    },
    { onConflict: 'provider,event_id' }
  )

  const eventCreatedIso = new Date(event.created * 1000).toISOString()

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    if (session.mode !== 'subscription') {
      return { ok: true, ignored: true }
    }
    const customerId = session.metadata?.peak_customer_id
    const planId = session.metadata?.peak_plan_id
    const stripeSubId =
      typeof session.subscription === 'string'
        ? session.subscription
        : session.subscription?.id ?? null
    const stripeCustId =
      typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null

    if (!customerId || !planId || !stripeSubId) {
      return { ok: false, error: 'Missing Peak Club subscription metadata on checkout session.' }
    }

    if (stripeCustId) {
      await db
        .from('customers')
        .update({ stripe_customer_id: stripeCustId })
        .eq('id', customerId)
    }

    const { data: plan } = await db
      .from('membership_plans')
      .select('id, billing_interval, price_gbp, vat_rate')
      .eq('id', planId)
      .maybeSingle()

    if (!plan) return { ok: false, error: 'Peak Club plan not found.' }

    const breakdown = computeSubscriptionVatBreakdown(Number(plan.price_gbp), Number(plan.vat_rate))

    const coolingOffEnds = new Date(event.created * 1000 + 14 * 86_400_000).toISOString()

    const sessionPaid =
      session.payment_status === 'paid' || session.payment_status === 'no_payment_required'
    const initialStatus = sessionPaid ? 'active' : 'incomplete'

    const { data: subRow } = await db
      .from('customer_subscriptions')
      .upsert(
        {
          customer_id: customerId,
          plan_id: planId,
          stripe_customer_id: stripeCustId,
          stripe_subscription_id: stripeSubId,
          stripe_checkout_session_id: session.id,
          status: initialStatus,
          billing_interval: plan.billing_interval,
          gross_amount_gbp: breakdown.grossAmountGbp,
          vat_amount_gbp: breakdown.vatAmountGbp,
          net_amount_gbp: breakdown.netAmountGbp,
          cooling_off_ends_at: coolingOffEnds,
          pre_contract_accepted_at: session.metadata?.pre_contract_accepted_at ?? eventCreatedIso,
          last_stripe_event_created_at: eventCreatedIso,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'stripe_subscription_id' }
      )
      .select('id')
      .single()

    await db.from('subscription_events').insert({
      subscription_id: subRow?.id ?? null,
      customer_id: customerId,
      stripe_event_id: event.id,
      event_type: event.type,
      new_status: initialStatus,
      amount_gbp: breakdown.grossAmountGbp,
      actor_type: 'stripe',
      payload_summary: { sessionId: session.id, stripeSubscriptionId: stripeSubId, paymentStatus: session.payment_status },
    })

    if (sessionPaid) {
      await createCustomerNotification({
        customerId,
        eventType: 'peak_club_plus_activated',
        title: 'Peak Club Plus Activated',
        body: 'Your Peak Club Plus membership is now active.',
        actionUrl: '/account/peak-club/manage',
        entityType: 'customer_subscription',
        entityId: subRow?.id ?? null,
      })
    }

    await db
      .from('webhook_events')
      .update({ status: 'processed', processed_at: new Date().toISOString() })
      .eq('provider', 'stripe')
      .eq('event_id', event.id)

    return { ok: true }
  }

  if (
    event.type === 'customer.subscription.created' ||
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    const subObj = event.data.object as Stripe.Subscription
    const item = subObj.items?.data[0]
    const { data: existingSub } = await db
      .from('customer_subscriptions')
      .select('id, customer_id, status, last_stripe_event_created_at')
      .eq('stripe_subscription_id', subObj.id)
      .maybeSingle()

    const customerId = existingSub?.customer_id ?? subObj.metadata?.peak_customer_id
    if (!customerId) {
      return { ok: true, ignored: true }
    }

    // Out-of-order protection: ignore stale events older than last recorded Stripe timestamp
    if (
      existingSub?.last_stripe_event_created_at &&
      new Date(existingSub.last_stripe_event_created_at).getTime() > event.created * 1000
    ) {
      await db.from('subscription_events').insert({
        subscription_id: existingSub.id,
        customer_id: customerId,
        stripe_event_id: event.id,
        event_type: `${event.type}.stale_ignored`,
        previous_status: existingSub.status,
        new_status: existingSub.status,
        actor_type: 'stripe',
      })
      return { ok: true, ignored: true }
    }

    const mappedStatus =
      event.type === 'customer.subscription.deleted'
        ? 'canceled'
        : mapStripeSubscriptionStatus(subObj.status)

    // Stripe keeps the billing period on the item, not on the subscription
    const periodStart = item?.current_period_start ? new Date(item.current_period_start * 1000).toISOString() : null
    const periodEnd = item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null

    const graceEnd =
      mappedStatus === 'past_due'
        ? new Date(Date.now() + GRACE_PERIOD_DAYS * 86_400_000).toISOString()
        : null

    if (existingSub) {
      // After a switch between monthly and annual, the record must show the new plan and price
      const { data: plan } = item?.price?.id
        ? await db.from('membership_plans').select('id, billing_interval, price_gbp, vat_rate').eq('stripe_price_id', item.price.id).maybeSingle()
        : { data: null }
      const price = plan && computeSubscriptionVatBreakdown(Number(plan.price_gbp), Number(plan.vat_rate))

      await db
        .from('customer_subscriptions')
        .update({
          status: mappedStatus,
          ...(plan && price && {
            plan_id: plan.id,
            billing_interval: plan.billing_interval,
            gross_amount_gbp: price.grossAmountGbp,
            vat_amount_gbp: price.vatAmountGbp,
            net_amount_gbp: price.netAmountGbp,
          }),
          current_period_start: periodStart,
          current_period_end: periodEnd,
          grace_period_ends_at: graceEnd,
          cancel_at_period_end: Boolean(subObj.cancel_at_period_end),
          canceled_at: subObj.canceled_at
            ? new Date(subObj.canceled_at * 1000).toISOString()
            : null,
          ended_at: subObj.ended_at ? new Date(subObj.ended_at * 1000).toISOString() : null,
          last_stripe_event_created_at: eventCreatedIso,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingSub.id)

      await db.from('subscription_events').insert({
        subscription_id: existingSub.id,
        customer_id: customerId,
        stripe_event_id: event.id,
        event_type: event.type,
        previous_status: existingSub.status,
        new_status: mappedStatus,
        actor_type: 'stripe',
      })
    }

    return { ok: true }
  }

  if (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed') {
    const invoice = event.data.object as Stripe.Invoice
    const invoiced = invoice.parent?.subscription_details?.subscription
    const stripeSubId = typeof invoiced === 'string' ? invoiced : invoiced?.id ?? null
    if (!stripeSubId) return { ok: true, ignored: true }

    const { data: existingSub } = await db
      .from('customer_subscriptions')
      .select('id, customer_id, status')
      .eq('stripe_subscription_id', stripeSubId)
      .maybeSingle()

    if (!existingSub) return { ok: true, ignored: true }

    const nextStatus = event.type === 'invoice.paid' ? 'active' : 'past_due'
    const graceEnd =
      nextStatus === 'past_due'
        ? new Date(Date.now() + GRACE_PERIOD_DAYS * 86_400_000).toISOString()
        : null

    await db
      .from('customer_subscriptions')
      .update({
        status: nextStatus,
        grace_period_ends_at: graceEnd,
        last_stripe_event_created_at: eventCreatedIso,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingSub.id)

    const amountGbp =
      typeof invoice.amount_paid === 'number'
        ? Math.round(invoice.amount_paid) / 100
        : undefined

    await db.from('subscription_events').insert({
      subscription_id: existingSub.id,
      customer_id: existingSub.customer_id,
      stripe_event_id: event.id,
      event_type: event.type,
      previous_status: existingSub.status,
      new_status: nextStatus,
      amount_gbp: amountGbp ?? null,
      actor_type: 'stripe',
    })

    if (event.type === 'invoice.payment_failed') {
      await createCustomerNotification({
        customerId: existingSub.customer_id,
        eventType: 'peak_club_payment_failed',
        title: 'Peak Club Plus Payment Action Needed',
        body: `Your renewal payment failed. Please update your payment method within ${GRACE_PERIOD_DAYS} days to keep Peak Club Plus active.`,
        actionUrl: '/account/peak-club/manage',
        entityType: 'customer_subscription',
        entityId: existingSub.id,
      })
    }

    return { ok: true }
  }

  return { ok: true, ignored: true }
}
