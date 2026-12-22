import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    await requireAdminSession('customers:read')
    const db = createSupabaseServiceClient()
    if (!db) {
      return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
    }

    const [custCountRes, subsRes, eventsRes] = await Promise.all([
      db
        .from('customers')
        .select('id', { count: 'exact', head: true })
        .not('auth_user_id', 'is', null),
      db
        .from('customer_subscriptions')
        .select(
          `
          id, customer_id, status, billing_interval, gross_amount_gbp, vat_amount_gbp,
          net_amount_gbp, current_period_end, cancel_at_period_end, canceled_at, created_at,
          customers ( id, email, first_name, last_name ),
          membership_plans ( name, slug )
        `
        )
        .order('created_at', { ascending: false })
        .limit(200),
      db
        .from('subscription_events')
        .select('id, subscription_id, customer_id, event_type, previous_status, new_status, amount_gbp, created_at')
        .order('created_at', { ascending: false })
        .limit(50),
    ])

    const subs = subsRes.data ?? []
    const activeMonthly = subs.filter((s: any) => s.status === 'active' && s.billing_interval === 'month')
    const activeAnnual = subs.filter((s: any) => s.status === 'active' && s.billing_interval === 'year')
    const pastDue = subs.filter((s: any) => s.status === 'past_due')
    const scheduledCancel = subs.filter((s: any) => s.status === 'active' && s.cancel_at_period_end)
    const canceled = subs.filter((s: any) => s.status === 'canceled' || s.status === 'expired')

    // Annual subscriptions contribute price/12 to MRR (never counted as 12 monthly transactions)
    const mrrGrossGbp =
      Math.round(
        (activeMonthly.reduce((sum: number, s: any) => sum + Number(s.gross_amount_gbp || 0), 0) +
          activeAnnual.reduce((sum: number, s: any) => sum + Number(s.gross_amount_gbp || 0) / 12, 0)) *
          100
      ) / 100
    const arrGrossGbp = Math.round(mrrGrossGbp * 12 * 100) / 100

    const mrrNetExVatGbp =
      Math.round(
        (activeMonthly.reduce((sum: number, s: any) => sum + Number(s.net_amount_gbp || 0), 0) +
          activeAnnual.reduce((sum: number, s: any) => sum + Number(s.net_amount_gbp || 0) / 12, 0)) *
          100
      ) / 100

    return NextResponse.json({
      ok: true,
      summary: {
        peakClubFreeMembers: custCountRes.count ?? 0,
        totalSubscriptions: subs.length,
        activeMonthlyCount: activeMonthly.length,
        activeAnnualCount: activeAnnual.length,
        pastDueCount: pastDue.length,
        scheduledCancelCount: scheduledCancel.length,
        canceledCount: canceled.length,
        mrrGrossGbp,
        arrGrossGbp,
        mrrNetExVatGbp,
      },
      subscriptions: subs,
      events: eventsRes.data ?? [],
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load Peak Club admin overview.' }, { status: 500 })
  }
}
