import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAuditLog } from '@/lib/admin/audit'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import { SHIPPING_CLASSES, type ShippingClass } from '@/config/delivery'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const days = z.number().int().min(0).max(60).nullable()
const schema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('rate'), id: z.string().uuid().nullable(), zoneId: z.string().uuid(), name: z.string().trim().min(2).max(80),
    priceGbp: z.number().min(0).max(1000), freeFromGbp: z.number().min(0).max(100_000).nullable(),
    classes: z.array(z.enum(SHIPPING_CLASSES.map((item) => item.value) as [ShippingClass, ...ShippingClass[]])).min(1), perItem: z.boolean(), daysMin: days, daysMax: days,
  }).refine((row) => (row.daysMin === null) === (row.daysMax === null) && (row.daysMin ?? 0) <= (row.daysMax ?? 0), 'Give both the shortest and longest time, or neither.'),
  z.object({ action: z.literal('remove_rate'), id: z.string().uuid() }),
  z.object({
    action: z.literal('zone'), id: z.string().uuid(),
    prefixes: z.array(z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}(\d{1,2}(-\d{1,2})?)?$/, 'Write each postcode area like BT, KA27 or PA20-49.')).max(200),
  }),
  z.object({
    action: z.literal('settings'), collection_enabled: z.boolean(), supplier_buffer_days: z.number().int().min(0).max(30),
    bike_handover_minutes: z.number().int().min(0).max(240),
  }),
])

export async function POST(req: Request) {
  try {
    const { profile } = await requireAdminSession('settings:manage')
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase is not configured.' }, { status: 503 })
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' }, { status: 400 })
    const input = parsed.data
    const now = new Date().toISOString()
    let error: { message: string } | null = null

    if (input.action === 'rate') {
      const { data: others } = await db.from('shipping_methods').select('id, name, shipping_classes').eq('zone_id', input.zoneId).eq('is_active', true)
      const clash = (others ?? []).find((row: any) => row.id !== input.id && row.shipping_classes.some((name: string) => (input.classes as string[]).includes(name)))
      if (clash) return NextResponse.json({ ok: false, error: `“${clash.name}” already covers one of those sizes in this area.` }, { status: 409 })
      const row = {
        zone_id: input.zoneId, name: input.name, base_rate_gbp: input.priceGbp, free_threshold_gbp: input.freeFromGbp, shipping_classes: input.classes,
        excluded_shipping_classes: [], per_item: input.perItem, delivery_days_min: input.daysMin, delivery_days_max: input.daysMax,
      }
      error = (input.id
        ? await db.from('shipping_methods').update(row).eq('id', input.id)
        : await db.from('shipping_methods').insert({ ...row, code: `rate-${crypto.randomUUID().slice(0, 8)}` })).error
    } else if (input.action === 'remove_rate') {
      error = (await db.from('shipping_methods').update({ is_active: false }).eq('id', input.id)).error
    } else if (input.action === 'zone') {
      if (input.prefixes.length === 0) {
        const { data: zone } = await db.from('shipping_zones').select('postcode_prefixes').eq('id', input.id).maybeSingle()
        if (zone?.postcode_prefixes?.length) return NextResponse.json({ ok: false, error: 'Leave at least one postcode area, or these places would be charged as mainland.' }, { status: 400 })
      }
      error = (await db.from('shipping_zones').update({ postcode_prefixes: input.prefixes }).eq('id', input.id)).error
    } else {
      const { action: _action, ...values } = input
      error = (await db.from('shop_settings').update({ ...values, updated_at: now }).eq('id', true)).error
    }
    if (error) throw new Error(error.message)
    await recordAuditLog({ actorId: profile.id, actorEmail: profile.email, action: `delivery.${input.action}`, entityType: 'delivery', entityId: 'id' in input && input.id ? input.id : 'settings', afterData: input })
    return NextResponse.json({ ok: true })
  } catch (err: any) {
    if (err instanceof AdminAuthorizationError) return NextResponse.json({ ok: false, error: err.message, code: err.code }, { status: err.httpStatus })
    console.error('[admin/delivery]', { message: err?.message })
    return NextResponse.json({ ok: false, error: 'That could not be saved.' }, { status: 500 })
  }
}
