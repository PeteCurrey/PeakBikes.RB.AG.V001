import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { AUTOMATION_TRIGGERS } from '@/lib/admin/marketing'
import { recordAuditLog } from '@/lib/admin/audit'

const automationRuleSchema = z.object({
  triggerType: z.enum(AUTOMATION_TRIGGERS),
  name: z.string().trim().min(2).max(160),
  isEnabled: z.boolean().default(false),
  requiresMarketingConsent: z.boolean().default(true),
  delayMinutes: z.coerce.number().int().min(0).default(60),
  templateSubject: z.string().trim().max(200).optional(),
})

export async function GET() {
  try {
    await requireAdminSession('marketing:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const [rulesRes, queueRes, bisRes] = await Promise.all([
      db.from('marketing_automations').select('*').order('trigger_type'),
      db.from('automation_queue').select('*').order('created_at', { ascending: false }).limit(50),
      db.from('back_in_stock_subscriptions').select('*, product_variants(sku, title)').limit(50),
    ])

    return NextResponse.json({
      ok: true,
      automations: rulesRes.data ?? [],
      queue: queueRes.data ?? [],
      backInStock: bisRes.data ?? [],
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load automations.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('marketing:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const parsed = automationRuleSchema.safeParse(await req.json())
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid automation rule.' }, { status: 400 })

    const { data, error } = await db
      .from('marketing_automations')
      .insert({
        trigger_type: parsed.data.triggerType,
        name: parsed.data.name,
        is_enabled: parsed.data.isEnabled,
        requires_marketing_consent: parsed.data.requiresMarketingConsent,
        delay_minutes: parsed.data.delayMinutes,
        template_subject: parsed.data.templateSubject ?? null,
        updated_by: profile.id,
        updated_at: new Date().toISOString(),
      })
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'marketing.automation_configured',
      entityType: 'marketing_automation',
      entityId: data.id,
      afterData: { triggerType: data.trigger_type, isEnabled: data.is_enabled },
    })

    return NextResponse.json({ ok: true, automation: data }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save automation.' }, { status: 500 })
  }
}
