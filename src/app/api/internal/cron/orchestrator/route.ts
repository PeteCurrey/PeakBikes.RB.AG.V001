import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { canSendAutomationMessage } from '@/lib/admin/marketing'
import { getChatbotSettings } from '@/lib/chatbot/settings'
import { enforceAiDataRetention } from '@/lib/chatbot/retention'
import { queueBookingReminders, queueServiceReminders, queueStockAlerts } from '@/lib/email/events'
import { queueBasketReminders } from '@/lib/email/baskets'
import { publishDueProducts } from '@/lib/admin/publish'
import { deliverDueEmails } from '@/lib/email/outbox'

/**
 * One scheduled job for everything. wrangler.jsonc (Cloudflare) and vercel.json (Vercel) each run it once a day:
 * 1. Releases expired checkout reservations (stock + discounts)
 * 2. Publishes scheduled products and CMS pages & revalidates sitemap
 * 3. Claims & processes automation_queue jobs (SKIP LOCKED + consent check)
 */
export async function GET(req: Request) {
  return handleOrchestrator(req)
}

export async function POST(req: Request) {
  return handleOrchestrator(req)
}

async function handleOrchestrator(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim()
  const authHeader = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim()

  const authorizedByCron = Boolean(cronSecret && authHeader && cronSecret === authHeader)
  if (!authorizedByCron) {
    try {
      await requireAdminSession('settings:manage')
    } catch (err) {
      if (err instanceof AdminAuthorizationError) {
        return NextResponse.json({ ok: false, error: err.message }, { status: err.httpStatus })
      }
      return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 })
    }
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  // 1. Expired reservations
  const { data: expiredCount } = await db.rpc('release_expired_order_reservations', { p_limit: 100 })

  // 2. Scheduled products, then scheduled pages and collections
  const products = await publishDueProducts(db).catch((error) => {
    console.error('[cron] scheduled products', error)
    return { published: 0, returnedToDraft: 0, failed: true }
  })
  const { data: cmsCount, error: cmsErr } = await db.rpc('process_scheduled_cms_publications')
  await db.from('cms_scheduled_jobs').insert({
    published_count: Number(cmsCount ?? 0),
    status: cmsErr ? 'failed' : 'succeeded',
    error_message: cmsErr?.message ?? null,
  })
  if (Number(cmsCount ?? 0) > 0) {
    revalidatePath('/')
    revalidatePath('/bikes')
    revalidatePath('/bikes/[subcat]', 'page')
    revalidatePath('/sitemap.xml')
    revalidatePath('/info/[slug]', 'page')
  }

  // 3. Automation queue (atomic claim + consent verification)
  const { data: claimed } = await db.rpc('claim_pending_automations', { p_limit: 50 })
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

  // 4. Tomorrow's booking reminders, then any email that is due or needs another try
  const remindersQueued = (await queueBookingReminders(db)) + (await queueServiceReminders(db))
  const stockAlertsQueued = await queueStockAlerts(db)
  const basketRemindersQueued = await queueBasketReminders(db)
  const email = await deliverDueEmails(db, 50)

  // 5. AI telemetry & research cache retention enforcement
  const { settings: aiSettings } = await getChatbotSettings()
  const aiRetention = await enforceAiDataRetention(aiSettings.retentionDays)

  return NextResponse.json({
    ok: true,
    stockAlertsQueued,
    basketRemindersQueued,
    expiredReservationsReleased: Number(expiredCount ?? 0),
    products,
    cmsPagesPublished: Number(cmsCount ?? 0),
    automationsClaimed: items.length,
    skippedNoConsent,
    deferredNoProvider,
    remindersQueued,
    email,
    aiRetention,
  })
}
