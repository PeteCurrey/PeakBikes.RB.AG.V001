import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { canCustomerAccessMembershipPlan } from '@/lib/customer/entitlement-rules'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import { getStripeBillingClient, isStripeBillingConfigured } from '@/lib/payments/stripe-billing'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const manageSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('cancel_at_period_end') }),
  z.object({ action: z.literal('cancel_immediately') }),
  z.object({ action: z.literal('resume') }),
  z.object({
    action: z.literal('change_plan'),
    planSlug: z.enum(['peak_club_plus_monthly', 'peak_club_plus_annual']),
  }),
  z.object({ action: z.literal('billing_portal') }),
])

export async function GET() {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const [entCtx, plansRes, eventsRes] = await Promise.all([
      getCustomerEntitlementContext(customer),
      db
        .from('membership_plans')
        .select('id, slug, name, billing_interval, price_gbp, vat_rate, currency, is_public, is_active')
        .eq('is_active', true)
        .order('price_gbp', { ascending: true }),
      db
        .from('subscription_events')
        .select('id, event_type, previous_status, new_status, amount_gbp, created_at')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ])

    const visiblePlans = (plansRes.data ?? []).filter((p: any) =>
      canCustomerAccessMembershipPlan({
        isPublic: Boolean(p.is_public),
        isActive: Boolean(p.is_active),
        customerEmail: customer.email,
        vercelEnv: process.env.VERCEL_ENV,
        allowlistEmails: process.env.PEAK_CLUB_TEST_ALLOWLIST_EMAILS,
      })
    )

    return NextResponse.json(
      {
        ok: true,
        tier: entCtx.tier,
        access: entCtx.access,
        enabledEntitlements: entCtx.enabledEntitlements,
        subscription: entCtx.subscription,
        plans: visiblePlans,
        events: eventsRes.data ?? [],
        stripeConfigured: isStripeBillingConfigured(),
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load subscription.' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = manageSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid subscription action.' }, { status: 400 })
    }

    const { data: sub } = await db
      .from('customer_subscriptions')
      .select('*')
      .eq('customer_id', customer.id)
      .in('status', ['trialing', 'active', 'past_due', 'canceled'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!sub) {
      return NextResponse.json({ ok: false, error: 'No subscription found.' }, { status: 404 })
    }

    const stripe = getStripeBillingClient()
    if (!isStripeBillingConfigured() || !stripe || !sub.stripe_subscription_id) {
      return NextResponse.json(
        {
          ok: false,
          code: 'stripe_test_not_configured',
          error: 'Stripe test-mode billing is not configured for live subscription mutations.',
        },
        { status: 503 }
      )
    }

    const input = parsed.data
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3000'

    if (input.action === 'billing_portal') {
      if (!sub.stripe_customer_id) {
        return NextResponse.json({ ok: false, error: 'No Stripe customer linked.' }, { status: 400 })
      }
      const portal = await stripe.billingPortal.sessions.create({
        customer: sub.stripe_customer_id,
        return_url: `${siteUrl}/account/peak-club/manage`,
      })
      return NextResponse.json({ ok: true, url: portal.url })
    }

    if (input.action === 'cancel_at_period_end') {
      await stripe.subscriptions.update(sub.stripe_subscription_id, {
        cancel_at_period_end: true,
      })
      await db
        .from('customer_subscriptions')
        .update({
          cancel_at_period_end: true,
          canceled_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', sub.id)
      await db.from('subscription_events').insert({
        subscription_id: sub.id,
        customer_id: customer.id,
        event_type: 'customer.cancel_at_period_end',
        previous_status: sub.status,
        new_status: sub.status,
        actor_type: 'customer',
        actor_id: customer.id,
      })
      return NextResponse.json({ ok: true, message: 'Cancellation scheduled for end of billing period.' })
    }

    if (input.action === 'cancel_immediately') {
      await stripe.subscriptions.cancel(sub.stripe_subscription_id)
      const nowIso = new Date().toISOString()
      await db
        .from('customer_subscriptions')
        .update({
          status: 'canceled',
          cancel_at_period_end: false,
          canceled_at: nowIso,
          ended_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', sub.id)
      await db.from('subscription_events').insert({
        subscription_id: sub.id,
        customer_id: customer.id,
        event_type: 'customer.canceled_immediately',
        previous_status: sub.status,
        new_status: 'canceled',
        actor_type: 'customer',
        actor_id: customer.id,
      })
      return NextResponse.json({ ok: true, message: 'Subscription cancelled immediately. Peak Club Free remains active.' })
    }

    if (input.action === 'resume') {
      await stripe.subscriptions.update(sub.stripe_subscription_id, {
        cancel_at_period_end: false,
      })
      await db
        .from('customer_subscriptions')
        .update({
          cancel_at_period_end: false,
          canceled_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', sub.id)
      return NextResponse.json({ ok: true, message: 'Auto-renewal resumed.' })
    }

    // change_plan
    const { data: targetPlan } = await db
      .from('membership_plans')
      .select('*')
      .eq('slug', input.planSlug)
      .eq('is_active', true)
      .maybeSingle()

    if (!targetPlan) {
      return NextResponse.json({ ok: false, error: 'Target plan not found.' }, { status: 404 })
    }

    const canAccessTargetPlan = canCustomerAccessMembershipPlan({
      isPublic: Boolean(targetPlan.is_public),
      isActive: Boolean(targetPlan.is_active),
      customerEmail: customer.email,
      vercelEnv: process.env.VERCEL_ENV,
      allowlistEmails: process.env.PEAK_CLUB_TEST_ALLOWLIST_EMAILS,
    })

    if (!canAccessTargetPlan) {
      return NextResponse.json(
        { ok: false, code: 'plan_not_public', error: 'Target plan is not publicly available.' },
        { status: 403 }
      )
    }

    if (!targetPlan.stripe_price_id) {
      return NextResponse.json({ ok: false, error: 'Target Stripe price not configured.' }, { status: 400 })
    }

    const stripeSub = await stripe.subscriptions.retrieve(sub.stripe_subscription_id)
    const itemId = stripeSub.items.data[0]?.id
    if (!itemId) {
      return NextResponse.json({ ok: false, error: 'Subscription item not found.' }, { status: 400 })
    }

    await stripe.subscriptions.update(sub.stripe_subscription_id, {
      items: [{ id: itemId, price: targetPlan.stripe_price_id }],
      proration_behavior: 'create_prorations',
    })

    return NextResponse.json({ ok: true, message: `Plan updated to ${targetPlan.name}.` })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to update subscription.' }, { status: 500 })
  }
}
