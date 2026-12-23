import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { emailBooking } from '@/lib/email/events'
import { recordAuditLog } from '@/lib/admin/audit'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { generateServiceReference } from '@/lib/customer/bikes'
import { BOOKING_STATUSES } from '@/lib/services/shared'

const PRICING_MODES = ['fixed', 'starting_from', 'subject_to_inspection', 'quote_only'] as const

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
        .limit(150),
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

const toggleSlotSchema = z.object({
  action: z.literal('toggle_slot'),
  slotId: z.string().uuid(),
  isActive: z.boolean(),
})

const upsertAreaSchema = z.object({
  action: z.literal('upsert_area'),
  id: z.string().uuid().optional(),
  postcodePrefix: z.string().trim().min(2).max(12),
  zoneName: z.string().trim().min(2).max(120),
  townsCovered: z.string().trim().max(300).optional().nullable(),
  travelSurchargeGbp: z.coerce.number().min(0).max(500).default(0),
  minimumBookingGbp: z.coerce.number().min(0).max(1000).optional().nullable(),
  isActive: z.boolean().default(true),
  notes: z.string().trim().max(500).optional().nullable(),
})

const updateEnquirySchema = z.object({
  action: z.literal('update_area_enquiry'),
  enquiryId: z.string().uuid(),
  status: z.enum(['new', 'reviewed', 'notified', 'closed']),
})

const upsertCategorySchema = z.object({
  action: z.literal('upsert_category'),
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
})

const upsertServiceSchema = z.object({
  action: z.literal('upsert_service'),
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  slug: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2).max(160),
  shortDescription: z.string().trim().min(4).max(500),
  symptomsOrReasons: z.string().trim().max(1000).optional().nullable(),
  workInvolves: z.string().trim().min(4).max(2000),
  supportedBikeTypes: z.array(z.string().trim().min(1)).min(1),
  operationMode: z.enum(['workshop_only', 'mobile_only', 'both']),
  workshopCapabilityVerified: z.boolean(),
  mobileCapabilityVerified: z.boolean(),
  partsIncluded: z.boolean().default(false),
  partsNote: z.string().trim().max(500).optional().nullable(),
  pricingMode: z.enum(PRICING_MODES).default('quote_only'),
  workshopPriceGbp: z.coerce.number().min(0).max(10000).optional().nullable(),
  mobilePriceGbp: z.coerce.number().min(0).max(10000).optional().nullable(),
  isPriceConfirmed: z.boolean(),
  estimatedDurationMinutes: z.coerce.number().int().min(5).max(1440).optional().nullable(),
  isDurationConfirmed: z.boolean(),
  limitations: z.string().trim().max(1000).optional().nullable(),
  inclusions: z.array(z.string().trim()).optional(),
  exclusions: z.array(z.string().trim()).optional(),
  bookingRequirements: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
})

const updateBookingSchema = z.object({
  action: z.literal('update_booking'),
  bookingId: z.string().uuid(),
  status: z.enum(BOOKING_STATUSES),
  bookingKind: z.enum(['confirmed_appointment', 'booking_request']).optional(),
  assignSlotId: z.string().uuid().optional().nullable(),
  quotedLabourGbp: z.coerce.number().min(0).max(10000).optional().nullable(),
  partsEstimateGbp: z.coerce.number().min(0).max(10000).optional().nullable(),
  serviceNotes: z.string().trim().max(3000).optional().nullable(),
  completedWorkSummary: z.string().trim().max(3000).optional().nullable(),
  partsUsedSummary: z.string().trim().max(2000).optional().nullable(),
})

const emailBookingSchema = z.object({
  action: z.literal('email_booking'),
  bookingId: z.string().uuid(),
  kind: z.enum(['estimate', 'awaiting_parts']),
})

const updatePlanSchema = z.object({
  action: z.literal('update_plan'),
  planId: z.string().uuid(),
  name: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().min(2).max(300).optional(),
  intendedCustomer: z.string().trim().min(2).max(400).optional(),
  recommendedFrequency: z.string().trim().min(2).max(300).optional(),
  pricingMode: z.enum(PRICING_MODES).optional(),
  priceGbp: z.coerce.number().min(0).max(5000).optional().nullable(),
  isPriceConfirmed: z.boolean(),
  estimatedDurationMinutes: z.coerce.number().int().min(10).max(1440).optional().nullable(),
  isDurationConfirmed: z.boolean(),
  workshopCapabilityVerified: z.boolean(),
  inclusions: z.array(z.string().trim()).optional(),
  exclusions: z.array(z.string().trim()).optional(),
  labourNote: z.string().trim().max(1000).optional(),
  sortOrder: z.coerce.number().int().min(0).max(100).optional(),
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
    const parsed = upsertAreaSchema.safeParse(body)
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
      notes: d.notes || null,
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

  if (body?.action === 'upsert_category') {
    const admin = await requireAdminSession('products:write')
    const parsed = upsertCategorySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const d = parsed.data
    const payload = {
      slug: d.slug.toLowerCase(),
      name: d.name,
      description: d.description || null,
      sort_order: d.sortOrder,
      is_active: d.isActive,
      updated_at: new Date().toISOString(),
    }
    const res = d.id
      ? await db.from('service_categories').update(payload).eq('id', d.id).select('*').single()
      : await db
          .from('service_categories')
          .upsert(payload, { onConflict: 'slug' })
          .select('*')
          .single()

    if (res.error) {
      return NextResponse.json({ ok: false, error: res.error.message }, { status: 500 })
    }
    await recordAuditLog({
      actorId: admin.profile?.id ?? null,
      actorEmail: admin.profile?.email ?? 'admin',
      action: 'service_category.upserted',
      entityType: 'service_category',
      entityId: String(res.data.id),
      afterData: payload,
    })
    return NextResponse.json({ ok: true, category: res.data })
  }

  if (body?.action === 'upsert_service') {
    const admin = await requireAdminSession('products:write')
    const parsed = upsertServiceSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const d = parsed.data
    const payload = {
      category_id: d.categoryId ?? null,
      slug: d.slug.toLowerCase(),
      name: d.name,
      short_description: d.shortDescription,
      symptoms_or_reasons: d.symptomsOrReasons || null,
      work_involved: d.workInvolves,
      supported_bike_types: d.supportedBikeTypes,
      operation_mode: d.operationMode,
      workshop_capability_verified: d.workshopCapabilityVerified,
      mobile_capability_verified: d.mobileCapabilityVerified,
      parts_included: d.partsIncluded,
      parts_note:
        d.partsNote ||
        'Replacement parts and consumables are quoted and charged separately from labour.',
      pricing_mode: d.pricingMode,
      workshop_price_gbp: d.workshopPriceGbp ?? null,
      mobile_price_gbp: d.mobilePriceGbp ?? null,
      is_price_confirmed: d.isPriceConfirmed,
      estimated_duration_minutes: d.estimatedDurationMinutes ?? null,
      is_duration_confirmed: d.isDurationConfirmed,
      limitations: d.limitations || null,
      inclusions_json: d.inclusions ?? [],
      exclusions_json: d.exclusions ?? [],
      booking_requirements: d.bookingRequirements || null,
      sort_order: d.sortOrder,
      is_active: d.isActive,
      updated_at: new Date().toISOString(),
    }

    const res = d.id
      ? await db
          .from('service_catalog')
          .update(payload)
          .eq('id', d.id)
          .select('*, service_categories ( id, slug, name )')
          .single()
      : await db
          .from('service_catalog')
          .upsert(payload, { onConflict: 'slug' })
          .select('*, service_categories ( id, slug, name )')
          .single()

    if (res.error) {
      return NextResponse.json({ ok: false, error: res.error.message }, { status: 500 })
    }
    await recordAuditLog({
      actorId: admin.profile?.id ?? null,
      actorEmail: admin.profile?.email ?? 'admin',
      action: d.id ? 'service_catalog.updated' : 'service_catalog.created',
      entityType: 'service_catalog',
      entityId: String(res.data.id),
      afterData: payload,
    })
    return NextResponse.json({ ok: true, service: res.data })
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

    let slotId = existing.slot_id as string | null
    let bookingKind = d.bookingKind ?? existing.booking_kind
    let requestedDate = existing.requested_date
    let requestedWindow = existing.requested_window

    if ((d.status === 'cancelled' || d.status === 'rejected') && slotId) {
      await db.rpc('release_service_slot', { p_slot_id: slotId })
      slotId = null
    } else if (d.assignSlotId && d.assignSlotId !== slotId) {
      const { data: slotRow } = await db
        .from('service_availability_slots')
        .select('*')
        .eq('id', d.assignSlotId)
        .maybeSingle()

      if (!slotRow || slotRow.channel !== existing.channel || !slotRow.is_active) {
        return NextResponse.json(
          { ok: false, error: 'Selected appointment slot is invalid or inactive.' },
          { status: 409 }
        )
      }

      const { data: reservedOk } = await db.rpc('reserve_service_slot', {
        p_slot_id: d.assignSlotId,
      })
      if (!reservedOk) {
        return NextResponse.json(
          { ok: false, error: 'Selected appointment slot is already full.' },
          { status: 409 }
        )
      }

      if (slotId) {
        await db.rpc('release_service_slot', { p_slot_id: slotId })
      }
      slotId = d.assignSlotId
      bookingKind = 'confirmed_appointment'
      requestedDate = String(slotRow.slot_date)
      requestedWindow = String(slotRow.window_label)
    }

    let linkedServiceRecordId = existing.linked_service_record_id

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
          parts_replaced: d.partsUsedSummary || null,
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
        booking_kind: bookingKind,
        slot_id: slotId,
        requested_date: requestedDate,
        requested_window: requestedWindow,
        quoted_labour_gbp:
          d.quotedLabourGbp !== undefined ? d.quotedLabourGbp : existing.quoted_labour_gbp,
        parts_estimate_gbp:
          d.partsEstimateGbp !== undefined ? d.partsEstimateGbp : existing.parts_estimate_gbp,
        service_notes: d.serviceNotes !== undefined ? d.serviceNotes : existing.service_notes,
        completed_work_summary:
          d.completedWorkSummary !== undefined
            ? d.completedWorkSummary
            : existing.completed_work_summary,
        parts_used_summary:
          d.partsUsedSummary !== undefined ? d.partsUsedSummary : existing.parts_used_summary,
        linked_service_record_id: linkedServiceRecordId,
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
        beforeData: { status: existing.status, slot_id: existing.slot_id },
        afterData: {
          status: d.status,
          slot_id: slotId,
          linked_service_record_id: linkedServiceRecordId,
        },
      }),
    ])

    const moved =
      updated.requested_date !== existing.requested_date || updated.requested_window !== existing.requested_window
    if (updated.status !== existing.status || moved) {
      if (updated.status === 'confirmed' || updated.status === 'rescheduled') {
        await emailBooking(db, updated, 'confirmed')
      } else if (updated.status === 'completed' && updated.channel === 'workshop') {
        await emailBooking(db, updated, 'ready')
      } else if (updated.status === 'cancelled') {
        await emailBooking(db, updated, 'cancelled')
      }
    }

    return NextResponse.json({ ok: true, booking: updated })
  }

  if (body?.action === 'email_booking') {
    const admin = await requireAdminSession('orders:fulfil')
    const parsed = emailBookingSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const { data: booking } = await db
      .from('service_bookings')
      .select('*')
      .eq('id', parsed.data.bookingId)
      .maybeSingle()
    if (!booking) {
      return NextResponse.json({ ok: false, error: 'Booking not found.' }, { status: 404 })
    }
    if (parsed.data.kind === 'estimate' && booking.quoted_labour_gbp === null && booking.parts_estimate_gbp === null) {
      return NextResponse.json({ ok: false, error: 'Save a labour or parts amount first.' }, { status: 400 })
    }
    await emailBooking(db, booking, parsed.data.kind)
    await db.from('service_booking_events').insert({
      booking_id: booking.id,
      event_type: `email_${parsed.data.kind}`,
      previous_status: booking.status,
      new_status: booking.status,
      note: parsed.data.kind === 'estimate' ? 'Estimate emailed for approval.' : 'Customer told we are awaiting parts.',
      actor_type: 'admin',
      actor_id: admin.profile?.id ?? null,
    })
    return NextResponse.json({ ok: true })
  }

  if (body?.action === 'update_plan') {
    const admin = await requireAdminSession('products:write')
    const parsed = updatePlanSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const d = parsed.data

    const updatePayload: Record<string, unknown> = {
      price_gbp: d.priceGbp ?? null,
      is_price_confirmed: d.isPriceConfirmed,
      estimated_duration_minutes: d.estimatedDurationMinutes ?? null,
      is_duration_confirmed: d.isDurationConfirmed,
      workshop_capability_verified: d.workshopCapabilityVerified,
      is_active: d.isActive,
      updated_at: new Date().toISOString(),
    }
    if (d.name !== undefined) updatePayload.name = d.name
    if (d.tagline !== undefined) updatePayload.tagline = d.tagline
    if (d.intendedCustomer !== undefined) updatePayload.intended_customer = d.intendedCustomer
    if (d.recommendedFrequency !== undefined) updatePayload.recommended_frequency = d.recommendedFrequency
    if (d.pricingMode !== undefined) updatePayload.pricing_mode = d.pricingMode
    if (d.inclusions !== undefined) updatePayload.inclusions_json = d.inclusions
    if (d.exclusions !== undefined) updatePayload.exclusions_json = d.exclusions
    if (d.labourNote !== undefined) updatePayload.labour_note = d.labourNote
    if (d.sortOrder !== undefined) updatePayload.sort_order = d.sortOrder

    const { data, error } = await db
      .from('service_plans')
      .update(updatePayload)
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

  if (body?.action === 'toggle_slot') {
    const admin = await requireAdminSession('orders:fulfil')
    const parsed = toggleSlotSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const { data, error } = await db
      .from('service_availability_slots')
      .update({ is_active: parsed.data.isActive, updated_at: new Date().toISOString() })
      .eq('id', parsed.data.slotId)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    await recordAuditLog({
      actorId: admin.profile?.id ?? null,
      actorEmail: admin.profile?.email ?? 'admin',
      action: 'service_slot.toggled',
      entityType: 'service_availability_slot',
      entityId: parsed.data.slotId,
      afterData: { is_active: parsed.data.isActive },
    })
    return NextResponse.json({ ok: true, slot: data })
  }

  if (body?.action === 'update_area_enquiry') {
    const admin = await requireAdminSession('leads:write')
    const parsed = updateEnquirySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message }, { status: 400 })
    }
    const { data, error } = await db
      .from('mobile_area_enquiries')
      .update({ status: parsed.data.status })
      .eq('id', parsed.data.enquiryId)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    await recordAuditLog({
      actorId: admin.profile?.id ?? null,
      actorEmail: admin.profile?.email ?? 'admin',
      action: 'mobile_area_enquiry.updated',
      entityType: 'mobile_area_enquiry',
      entityId: parsed.data.enquiryId,
      afterData: { status: parsed.data.status },
    })
    return NextResponse.json({ ok: true, enquiry: data })
  }

  return NextResponse.json({ ok: false, error: 'Unsupported action.' }, { status: 400 })
}
