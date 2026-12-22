import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { generateServiceReference } from '@/lib/customer/bikes'
import { BOOKING_STATUSES } from '@/lib/services/bookings'

export async function GET() {
  await requireAdminSession('orders:read')
  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  const [bookingsRes, plansRes, catalogRes, categoriesRes, areasRes, slotsRes, enquiriesRes] =
    await Promise.all([
      db
        .from('service_bookings')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      db
        .from('service_plans')
        .select('*')
        .order('channel', { ascending: true })
        .order('sort_order', { ascending: true }),
      db
        .from('service_catalog')
        .select('*, service_categories ( id, slug, name )')
        .order('sort_order', { ascending: true }),
      db
        .from('service_categories')
        .select('*')
        .order('sort_order', { ascending: true }),
      db
        .from('mobile_service_areas')
        .select('*')
        .order('postcode_prefix', { ascending: true }),
      db
        .from('service_availability_slots')
        .select('*')
        .gte('slot_date', new Date().toISOString().slice(0, 10))
        .order('slot_date', { ascending: true })
        .order('start_time', { ascending: true })
        .limit(100),
      db
        .from('mobile_area_enquiries')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
    ])

  return NextResponse.json({
    ok: true,
    bookings: bookingsRes.data ?? [],
    plans: plansRes.data ?? [],
    catalog: catalogRes.data ?? [],
    categories: categoriesRes.data ?? [],
    areas: areasRes.data ?? [],
    slots: slotsRes.data ?? [],
    enquiries: enquiriesRes.data ?? [],
  })
}

const createSlotSchema = z.object({
  action: z.literal('create_slot'),
  channel: z.enum(['workshop', 'mobile']),
  slotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  windowLabel: z.string().trim().min(2).max(80),
  capacity: z.coerce.number().int().min(1).max(20).default(1),
  zoneName: z.string().trim().max(120).optional().nullable(),
})

const createAreaSchema = z.object({
  action: z.literal('upsert_area'),
  id: z.string().uuid().optional(),
  postcodePrefix: z.string().trim().min(2).max(12),
  zoneName: z.string().trim().min(2).max(120),
  townsCovered: z.string().trim().max(300).optional().nullable(),
  travelSurchargeGbp: z.coerce.number().min(0).max(500).default(0),
  minimumBookingGbp: z.coerce.number().min(0).max(1000).optional().nullable(),
  isActive: z.boolean().default(true),
})

const updateBookingSchema = z.object({
  action: z.literal('update_booking'),
  bookingId: z.string().uuid(),
  status: z.enum(BOOKING_STATUSES),
  bookingKind: z.enum(['confirmed_appointment', 'booking_request']).optional(),
  quotedLabourGbp: z.coerce.number().min(0).max(10000).optional().nullable(),
  partsEstimateGbp: z.coerce.number().min(0).max(10000).optional().nullable(),
  serviceNotes: z.string().trim().max(3000).optional().nullable(),
  completedWorkSummary: z.string().trim().max(3000).optional().nullable(),
})

const updatePlanSchema = z.object({
  action: z.literal('update_plan'),
  planId: z.string().uuid(),
  priceGbp: z.coerce.number().min(0).max(5000).optional().nullable(),
  isPriceConfirmed: z.boolean(),
  estimatedDurationMinutes: z.coerce.number().int().min(10).max(1440).optional().nullable(),
  isDurationConfirmed: z.boolean(),
  workshopCapabilityVerified: z.boolean(),
  isActive: z.boolean(),
})

const updateServiceSchema = z.object({
  action: z.literal('update_service'),
  serviceId: z.string().uuid(),
  operationMode: z.enum(['workshop_only', 'mobile_only', 'both']),
  workshopPriceGbp: z.coerce.number().min(0).max(5000).optional().nullable(),
  mobilePriceGbp: z.coerce.number().min(0).max(5000).optional().nullable(),
  isPriceConfirmed: z.boolean(),
  workshopCapabilityVerified: z.boolean(),
  mobileCapabilityVerified: z.boolean(),
  isActive: z.boolean(),
})

export async function POST(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  if (body?.action === 'create_slot') {
    const admin = await requireAdminSession('orders:fulfil')
    const parsed = createSlotSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const d = parsed.data
    const { data, error } = await db
      .from('service_availability_slots')
      .insert({
        channel: d.channel,
        slot_date: d.slotDate,
        start_time: d.startTime,
        end_time: d.endTime,
        window_label: d.windowLabel,
        capacity: d.capacity,
        zone_name: d.zoneName || null,
        is_active: true,
      })
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    await recordAuditLog({
      actorId: admin.profile?.id ?? null,
      actorEmail: admin.profile?.email ?? 'admin',
      action: 'service_slot.created',
      entityType: 'service_availability_slot',
      entityId: String(data.id),
      afterData: data,
    })
    return NextResponse.json({ ok: true, slot: data })
  }

  if (body?.action === 'upsert_area') {
    const admin = await requireAdminSession('settings:manage')
    const parsed = createAreaSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const d = parsed.data
    const payload = {
      postcode_prefix: d.postcodePrefix.toUpperCase(),
      zone_name: d.zoneName,
      towns_covered: d.townsCovered || null,
      travel_surcharge_gbp: d.travelSurchargeGbp,
      minimum_booking_gbp: d.minimumBookingGbp ?? null,
      is_active: d.isActive,
      updated_at: new Date().toISOString(),
    }

    const res = d.id
      ? await db.from('mobile_service_areas').update(payload).eq('id', d.id).select('*').single()
      : await db
          .from('mobile_service_areas')
          .upsert(payload, { onConflict: 'postcode_prefix' })
          .select('*')
          .single()

    if (res.error) {
      return NextResponse.json({ ok: false, error: res.error.message }, { status: 500 })
    }
    await recordAuditLog({
      actorId: admin.profile?.id ?? null,
      actorEmail: admin.profile?.email ?? 'admin',
      action: 'mobile_area.upserted',
      entityType: 'mobile_service_area',
      entityId: String(res.data.id),
      afterData: payload,
    })
    return NextResponse.json({ ok: true, area: res.data })
  }

  return NextResponse.json({ ok: false, error: 'Unsupported action.' }, { status: 400 })
}

export async function PATCH(req: Request) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  if (body?.action === 'update_booking') {
    const admin = await requireAdminSession('orders:fulfil')
    const parsed = updateBookingSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const d = parsed.data

    const { data: existing } = await db
      .from('service_bookings')
      .select('*')
      .eq('id', d.bookingId)
      .maybeSingle()

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Booking not found.' }, { status: 404 })
    }

    if (d.status === 'cancelled' && existing.slot_id) {
      await db.rpc('release_service_slot', { p_slot_id: existing.slot_id })
    }

    let linkedServiceRecordId = existing.linked_service_record_id

    // When completed for a registered customer bike, append a verified service record
    if (
      d.status === 'completed' &&
      existing.bike_id &&
      existing.customer_id &&
      !existing.linked_service_record_id
    ) {
      const { data: svcRec } = await db
        .from('bike_service_records')
        .insert({
          service_reference: generateServiceReference(),
          bike_id: existing.bike_id,
          customer_id: existing.customer_id,
          service_date: new Date().toISOString().slice(0, 10),
          service_type: existing.selected_service_title,
          service_provider:
            existing.channel === 'mobile'
              ? 'Peak Bikes Mobile Workshop'
              : 'Peak Bikes Chesterfield Workshop',
          work_performed:
            d.completedWorkSummary || d.serviceNotes || existing.issue_description,
          service_notes: d.serviceNotes || null,
          verification_status: 'admin_verified',
          recorded_by_type: 'admin',
          recorded_by_id: admin.profile?.id ?? null,
          verified_by: admin.profile?.id ?? null,
          verified_at: new Date().toISOString(),
        })
        .select('id')
        .single()

      if (svcRec?.id) {
        linkedServiceRecordId = svcRec.id
      }
    }

    const { data: updated, error } = await db
      .from('service_bookings')
      .update({
        status: d.status,
        booking_kind: d.bookingKind ?? existing.booking_kind,
        quoted_labour_gbp: d.quotedLabourGbp ?? existing.quoted_labour_gbp,
        parts_estimate_gbp: d.partsEstimateGbp ?? existing.parts_estimate_gbp,
        service_notes: d.serviceNotes ?? existing.service_notes,
        completed_work_summary: d.completedWorkSummary ?? existing.completed_work_summary,
        linked_service_record_id: linkedServiceRecordId,
        slot_id: d.status === 'cancelled' ? null : existing.slot_id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', d.bookingId)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    await Promise.all([
      db.from('service_booking_events').insert({
        booking_id: existing.id,
        event_type: 'admin_status_updated',
        previous_status: existing.status,
        new_status: d.status,
        note: d.serviceNotes || `Status updated to ${d.status} by ${admin.profile?.email || 'admin'}.`,
        actor_type: 'admin',
        actor_id: admin.profile?.id ?? null,
      }),
      existing.customer_id
        ? createCustomerNotification({
            customerId: existing.customer_id,
            eventType: 'service_booking_updated',
            title: `Booking ${existing.booking_reference}: ${d.status.replace(/_/g, ' ')}`,
            body: `${existing.selected_service_title} has been updated.`,
            actionUrl: '/account/services',
            entityType: 'service_booking',
            entityId: existing.id,
          })
        : Promise.resolve(),
      recordAuditLog({
        actorId: admin.profile?.id ?? null,
        actorEmail: admin.profile?.email ?? 'admin',
        action: 'service_booking.updated',
        entityType: 'service_booking',
        entityId: existing.id,
        beforeData: { status: existing.status },
        afterData: { status: d.status, linked_service_record_id: linkedServiceRecordId },
      }),
    ])

    return NextResponse.json({ ok: true, booking: updated })
  }

  if (body?.action === 'update_plan') {
    const admin = await requireAdminSession('products:write')
    const parsed = updatePlanSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const d = parsed.data
    const { data, error } = await db
      .from('service_plans')
      .update({
        price_gbp: d.priceGbp ?? null,
        is_price_confirmed: d.isPriceConfirmed,
        estimated_duration_minutes: d.estimatedDurationMinutes ?? null,
        is_duration_confirmed: d.isDurationConfirmed,
        workshop_capability_verified: d.workshopCapabilityVerified,
        is_active: d.isActive,
        updated_at: new Date().toISOString(),
      })
      .eq('id', d.planId)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    await recordAuditLog({
      actorId: admin.profile?.id ?? null,
      actorEmail: admin.profile?.email ?? 'admin',
      action: 'service_plan.updated',
      entityType: 'service_plan',
      entityId: d.planId,
      afterData: data,
    })
    return NextResponse.json({ ok: true, plan: data })
  }

  if (body?.action === 'update_service') {
    const admin = await requireAdminSession('products:write')
    const parsed = updateServiceSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const d = parsed.data
    const { data, error } = await db
      .from('service_catalog')
      .update({
        operation_mode: d.operationMode,
        workshop_price_gbp: d.workshopPriceGbp ?? null,
        mobile_price_gbp: d.mobilePriceGbp ?? null,
        is_price_confirmed: d.isPriceConfirmed,
        workshop_capability_verified: d.workshopCapabilityVerified,
        mobile_capability_verified: d.mobileCapabilityVerified,
        is_active: d.isActive,
        updated_at: new Date().toISOString(),
      })
      .eq('id', d.serviceId)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    await recordAuditLog({
      actorId: admin.profile?.id ?? null,
      actorEmail: admin.profile?.email ?? 'admin',
      action: 'service_catalog.updated',
      entityType: 'service_catalog',
      entityId: d.serviceId,
      afterData: data,
    })
    return NextResponse.json({ ok: true, service: data })
  }

  return NextResponse.json({ ok: false, error: 'Unsupported action.' }, { status: 400 })
}
