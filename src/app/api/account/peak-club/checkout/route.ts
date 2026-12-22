import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CustomerAuthorizationError, requireCustomerSession } from '@/lib/customer/auth'
import { canCustomerAccessMembershipPlan } from '@/lib/customer/entitlement-rules'
import { getStripeBillingClient, isStripeBillingConfigured } from '@/lib/payments/stripe-billing'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const checkoutSchema = z.object({
  planSlug: z.enum(['peak_club_plus_monthly', 'peak_club_plus_annual']),
  acceptedPreContract: z.literal(true, {
    message: 'You must confirm the pre-contract subscription terms before continuing.',
  }),
  idempotencyKey: z.string().trim().min(8).max(120),
})

export async function POST(req: Request) {
  try {
    const { customer } = await requireCustomerSession()
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const parsed = checkoutSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid checkout request.' },
        { status: 400 }
      )
    }

    // Prevent duplicate active subscriptions
    const { data: existingActive } = await db
      .from('customer_subscriptions')
      .select('id, status')
      .eq('customer_id', customer.id)
      .in('status', ['trialing', 'active', 'past_due'])
      .maybeSingle()

    if (existingActive) {
      return NextResponse.json(
        {
          ok: false,
          code: 'already_subscribed',
          error: 'You already have an active Peak Club Plus subscription.',
        },
        { status: 409 }
      )
    }

    const { data: plan } = await db
      .from('membership_plans')
      .select('*')
      .eq('slug', parsed.data.planSlug)
      .eq('is_active', true)
      .maybeSingle()

    if (!plan) {
      return NextResponse.json({ ok: false, error: 'Selected plan not found.' }, { status: 404 })
    }

    const canPurchasePlan = canCustomerAccessMembershipPlan({
      isPublic: Boolean(plan.is_public),
      isActive: Boolean(plan.is_active),
      customerEmail: customer.email,
      vercelEnv: process.env.VERCEL_ENV,
      allowlistEmails: process.env.PEAK_CLUB_TEST_ALLOWLIST_EMAILS,
    })

    if (!canPurchasePlan) {
      return NextResponse.json(
        {
          ok: false,
          code: 'plan_not_public',
          error: 'Peak Club Plus plans are not publicly available yet.',
        },
        { status: 403 }
      )
    }

    if (!isStripeBillingConfigured() || !plan.stripe_price_id) {
      return NextResponse.json(
        {
          ok: false,
          code: 'stripe_test_not_configured',
          error:
            'Stripe test-mode billing is not configured in this environment (STRIPE_SECRET_KEY / stripe_price_id required).',
        },
        { status: 503 }
      )
    }

    const stripe = getStripeBillingClient()
    if (!stripe) {
      return NextResponse.json({ ok: false, error: 'Stripe client unavailable.' }, { status: 503 })
    }

    const { data: custRow } = await db
      .from('customers')
      .select('stripe_customer_id')
      .eq('id', customer.id)
      .single()

    let stripeCustomerId = custRow?.stripe_customer_id as string | null
    if (!stripeCustomerId) {
      const createdStripeCust = await stripe.customers.create({
        email: customer.email,
        name: [customer.firstName, customer.lastName].filter(Boolean).join(' ') || undefined,
        metadata: { peak_customer_id: customer.id },
      })
      stripeCustomerId = createdStripeCust.id
      await db
        .from('customers')
        .update({ stripe_customer_id: stripeCustomerId })
        .eq('id', customer.id)
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3000'
    const acceptedAt = new Date().toISOString()

    const session = await stripe.checkout.sessions.create(
      {
        mode: 'subscription',
        customer: stripeCustomerId,
        line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
        success_url: `${siteUrl}/account/peak-club/manage?checkout=success`,
        cancel_url: `${siteUrl}/account/peak-club/upgrade?checkout=cancelled`,
        metadata: {
          peak_customer_id: customer.id,
          peak_plan_id: plan.id,
          pre_contract_accepted_at: acceptedAt,
        },
        subscription_data: {
          metadata: {
            peak_customer_id: customer.id,
            peak_plan_id: plan.id,
          },
        },
      },
      { idempotencyKey: `pk-sub-${customer.id}-${parsed.data.idempotencyKey}` }
    )

    return NextResponse.json({ ok: true, url: session.url, sessionId: session.id })
  } catch (err) {
    if (err instanceof CustomerAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to start subscription checkout.' }, { status: 500 })
  }
}
