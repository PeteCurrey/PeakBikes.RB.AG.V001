import { NextResponse } from 'next/server'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { campaignSchema, discountSchema } from '@/lib/admin/marketing'
import { recordAuditLog } from '@/lib/admin/audit'

export async function GET() {
  try {
    await requireAdminSession('marketing:read')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const [dRes, cRes] = await Promise.all([
      db.from('discounts').select('*').order('created_at', { ascending: false }).limit(100),
      db.from('campaigns').select('*').order('created_at', { ascending: false }).limit(100),
    ])

    return NextResponse.json({
      ok: true,
      discounts: dRes.data ?? [],
      campaigns: cRes.data ?? [],
    })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to load marketing data.' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('marketing:write')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })

    const body = await req.json()

    if (body?.entity === 'campaign') {
      const parsed = campaignSchema.safeParse(body)
      if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid campaign payload.' }, { status: 400 })

      const { data, error } = await db
        .from('campaigns')
        .upsert(
          {
            slug: parsed.data.slug,
            name: parsed.data.name,
            channel: parsed.data.channel,
            status: parsed.data.status,
            budget_gbp: parsed.data.budgetGbp ?? null,
            starts_at: parsed.data.startsAt ?? null,
            ends_at: parsed.data.endsAt ?? null,
            notes: parsed.data.notes ?? null,
            created_by: profile.id,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'slug' }
        )
        .select('*')
        .single()

      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

      await recordAuditLog({
        actorId: profile.id,
        actorEmail: profile.email,
        action: 'marketing.campaign_saved',
        entityType: 'campaign',
        entityId: data.id,
        afterData: { slug: data.slug, status: data.status },
      })
      return NextResponse.json({ ok: true, campaign: data }, { status: 201 })
    }

    const parsed = discountSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'Invalid discount payload.' }, { status: 400 })

    const { data, error } = await db
      .from('discounts')
      .upsert(
        {
          code: parsed.data.code,
          title: parsed.data.title,
          discount_type: parsed.data.discountType,
          value: parsed.data.value,
          min_order_gbp: parsed.data.minOrderGbp,
          max_uses: parsed.data.maxUses ?? null,
          starts_at: parsed.data.startsAt ?? null,
          ends_at: parsed.data.endsAt ?? null,
          is_active: parsed.data.isActive,
          created_by: profile.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'code' }
      )
      .select('*')
      .single()

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 })

    await recordAuditLog({
      actorId: profile.id,
      actorEmail: profile.email,
      action: 'marketing.discount_saved',
      entityType: 'discount',
      entityId: data.id,
      afterData: { code: data.code, type: data.discount_type, value: data.value },
    })

    return NextResponse.json({ ok: true, discount: data }, { status: 201 })
  } catch (err) {
    if (err instanceof AdminAuthorizationError) {
      return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    }
    return NextResponse.json({ ok: false, error: 'Failed to save marketing item.' }, { status: 500 })
  }
}
