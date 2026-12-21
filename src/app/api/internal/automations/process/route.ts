import { NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { canSendAutomationMessage } from '@/lib/admin/marketing'

/**
 * Recurring worker for automation_queue using claim_pending_automations() (SKIP LOCKED).
 * Re-verifies marketing consent immediately before any external send.
 */
export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim()
  const authHeader = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim()

  const authorizedByCron = Boolean(cronSecret && authHeader && cronSecret === authHeader)
  if (!authorizedByCron) {
    try {
      await requireAdminSession('marketing:write')
    } catch (err) {
      if (err instanceof AdminAuthorizationError) {
        return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
      }
      return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 })
    }
  }

  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

  const { data: claimed, error: claimErr } = await db.rpc('claim_pending_automations', {
    p_limit: 50,
  })

  if (claimErr) {
    return NextResponse.json({ ok: false, error: claimErr.message }, { status: 500 })
  }

  const items = (claimed as any[]) ?? []
  const hasEmailProvider = Boolean(process.env.RESEND_API_KEY?.trim())
  let skippedNoConsent = 0
  let deferredNoProvider = 0

  for (const item of items) {
    const requiresConsent = item.trigger_type !== 'post_purchase'
    let optedIn = false

    if (item.customer_id) {
      const { data: cust } = await db
        .from('customers')
        .select('marketing_opt_in')
        .eq('id', item.customer_id)
        .maybeSingle()
      optedIn = Boolean(cust?.marketing_opt_in)
    }

    if (!canSendAutomationMessage({ requiresMarketingConsent: requiresConsent, customerMarketingOptIn: optedIn })) {
      await db
        .from('automation_queue')
        .update({ status: 'skipped_no_consent', updated_at: new Date().toISOString() })
        .eq('id', item.id)
      skippedNoConsent++
      continue
    }

    if (!hasEmailProvider) {
      await db
        .from('automation_queue')
        .update({
          status: 'failed',
          attempts: (item.attempts ?? 0) + 1,
          last_error: 'Email provider credentials (RESEND_API_KEY) not configured.',
          next_retry_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', item.id)
      deferredNoProvider++
    }
  }

  return NextResponse.json({
    ok: true,
    claimed: items.length,
    skippedNoConsent,
    deferredNoProvider,
  })
}
