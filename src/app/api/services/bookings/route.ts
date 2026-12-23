import { isMobileServiceLive } from '@/config/facts'
import { NextResponse } from 'next/server'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { emailBooking } from '@/lib/email/events'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { recordAuditLog } from '@/lib/admin/audit'
import { checkMobilePostcodeCoverage } from '@/lib/services/areas'
import {
  buildDuplicateGuardKey,
  generateBookingReference,
  serviceBookingCreateSchema,
} from '@/lib/services/bookings'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function GET() {
  const session = await getCustomerSessionContext()
  if (session.status !== 'authenticated' || !session.customer) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 })
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase is not configured.' }, { status: 503 })
  }

  const { data, error } = await db
    .from('service_bookings')
    .select('*')
    .eq('customer_id', session.customer.id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, bookings: data ?? [] })
}

export async function POST(req: Request) {
  const ip = getClientIp(req)

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const parsed = serviceBookingCreateSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Please check your booking details.' },
      { status: 400 }
    )
  }

  const input = parsed.data
  if (input.website_hp && input.website_hp.trim().length > 0) {
    return NextResponse.json({ ok: true, bookingReference: 'PB-BK-FILTERED' })
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json(
      { ok: false, error: 'Booking system is not configured.' },
      { status: 503 }
    )
  }

  if (await isRateLimited(db, 'booking', ip, 10, 600)) {
    return NextResponse.json(
      { ok: false, error: 'Too many booking attempts. Please wait a few minutes and try again.' },
      { status: 429 }
    )
  }

  const session = await getCustomerSessionContext()
  const customerId = session.status === 'authenticated' && session.customer ? session.customer.id : null

  // Validate bike ownership if bikeId is supplied
  if (input.bikeId) {
    if (!customerId) {
      return NextResponse.json(
        { ok: false, error: 'You must be signed in to book using a saved garage bike.' },
        { status: 401 }
      )
    }
    const { data: bikeRow } = await db
      .from('customer_bikes')
      .select('id')
      .eq('id', input.bikeId)
      .eq('customer_id', customerId)
      .maybeSingle()

    if (!bikeRow) {
      return NextResponse.json(
        { ok: false, error: 'Selected garage bike was not found on your account.' },
        { status: 403 }
      )
    }
  }

  // Validate mobile postcode coverage
  let areaId: string | null = null
  let travelSurchargeGbp = 0
  let normalizedPostcode: string | null = null

  if (input.channel === 'mobile') {
    if (!isMobileServiceLive()) {
      return NextResponse.json(
        { ok: false, code: 'MOBILE_CLOSED', error: 'Mobile bookings are not open yet. You can book our workshop instead.' },
        { status: 409 }
      )
    }
    const coverage = await checkMobilePostcodeCoverage(input.servicePostcode ?? '')
    if (!coverage.covered || !coverage.area) {
      return NextResponse.json(
        {
          ok: false,
          code: 'OUT_OF_AREA',
          error: coverage.message,
        },
        { status: 422 }
      )
    }
    normalizedPostcode = coverage.normalizedPostcode
    areaId = UUID_RE.test(coverage.area.id) ? coverage.area.id : null
    travelSurchargeGbp = coverage.area.travelSurchargeGbp
  }

  // Check slot availability if a real slotId is selected
  let slotReserved = false
  let bookingKind: 'confirmed_appointment' | 'booking_request' = 'booking_request'
  let initialStatus: 'confirmed' | 'pending_review' = 'pending_review'
  let resolvedDate = input.requestedDate ?? null
  let resolvedWindow = input.requestedWindow ?? null

  if (input.slotId) {
    const { data: slotRow } = await db
      .from('service_availability_slots')
      .select('id, channel, slot_date, window_label, is_active, capacity, booked_count')
      .eq('id', input.slotId)
      .maybeSingle()

    if (!slotRow || slotRow.channel !== input.channel || !slotRow.is_active) {
      return NextResponse.json(
        { ok: false, error: 'Selected appointment slot is no longer available.' },
        { status: 409 }
      )
    }

    const { data: reservedOk, error: reserveErr } = await db.rpc('reserve_service_slot', {
      p_slot_id: input.slotId,
    })

    if (reserveErr || !reservedOk) {
      return NextResponse.json(
        { ok: false, error: 'That appointment slot was just taken. Please pick another slot.' },
        { status: 409 }
      )
    }

    slotReserved = true
    bookingKind = 'confirmed_appointment'
    initialStatus = 'confirmed'
    resolvedDate = String(slotRow.slot_date)
    resolvedWindow = String(slotRow.window_label)
  }

  const dateKey = resolvedDate || 'flexible'
  const bikeKey = input.bikeId || `${input.bikeType}-${input.bikeManufacturer ?? ''}-${input.bikeModel ?? ''}`
  const duplicateGuardKey = buildDuplicateGuardKey({
    channel: input.channel,
    email: input.customerEmail,
    bikeKey,
    serviceTitle: input.selectedServiceTitle,
    dateKey,
  })

  // Check for existing active duplicate booking
  const { data: existingDup } = await db
    .from('service_bookings')
    .select('booking_reference')
    .eq('duplicate_guard_key', duplicateGuardKey)
    .not('status', 'in', '(cancelled,completed,rejected)')
    .maybeSingle()

  if (existingDup) {
    if (slotReserved && input.slotId) {
      await db.rpc('release_service_slot', { p_slot_id: input.slotId })
    }
    return NextResponse.json(
      {
        ok: false,
        error: `An active booking (${existingDup.booking_reference}) already exists for this bicycle, service, and date.`,
      },
      { status: 409 }
    )
  }

  const bookingReference = generateBookingReference()

  const { data: inserted, error: insertError } = await db
    .from('service_bookings')
    .insert({
      booking_reference: bookingReference,
      channel: input.channel,
      booking_kind: bookingKind,
      status: initialStatus,
      customer_id: customerId,
      customer_name: input.customerName,
      customer_email: input.customerEmail.toLowerCase(),
      customer_phone: input.customerPhone,
      bike_id: input.bikeId ?? null,
      bike_type: input.bikeType,
      bike_manufacturer: input.bikeManufacturer?.trim() || null,
      bike_model: input.bikeModel?.trim() || null,
      bike_year: input.bikeYear ?? null,
      bike_serial_number: input.bikeSerialNumber?.trim() || null,
      bike_notes: input.bikeNotes?.trim() || null,
      service_plan_id: input.servicePlanId && UUID_RE.test(input.servicePlanId) ? input.servicePlanId : null,
      service_catalog_id:
        input.serviceCatalogId && UUID_RE.test(input.serviceCatalogId) ? input.serviceCatalogId : null,
      selected_service_title: input.selectedServiceTitle,
      issue_description: input.issueDescription,
      photo_paths: input.photoPaths ?? [],
      slot_id: input.slotId ?? null,
      requested_date: resolvedDate,
      requested_window: resolvedWindow,
      service_postcode: normalizedPostcode,
      service_address_line1: input.serviceAddressLine1?.trim() || null,
      service_address_line2: input.serviceAddressLine2?.trim() || null,
      service_city: input.serviceCity?.trim() || null,
      parking_access_notes: input.parkingAccessNotes?.trim() || null,
      area_id: areaId,
      travel_surcharge_gbp: travelSurchargeGbp,
      duplicate_guard_key: duplicateGuardKey,
    })
    .select('*')
    .single()

  if (insertError || !inserted) {
    if (slotReserved && input.slotId) {
      await db.rpc('release_service_slot', { p_slot_id: input.slotId })
    }
    return NextResponse.json(
      { ok: false, error: insertError?.message || 'Unable to save booking.' },
      { status: 500 }
    )
  }

  await Promise.all([
    db.from('service_booking_events').insert({
      booking_id: inserted.id,
      event_type: bookingKind === 'confirmed_appointment' ? 'appointment_confirmed' : 'request_submitted',
      previous_status: null,
      new_status: initialStatus,
      note:
        bookingKind === 'confirmed_appointment'
          ? `Confirmed ${input.channel} slot for ${resolvedDate} (${resolvedWindow}).`
          : `Submitted ${input.channel} booking request for ${resolvedDate ?? 'flexible date'}.`,
      actor_type: 'customer',
      actor_id: customerId,
    }),
    db.from('admin_notifications').insert({
      title: `New ${input.channel === 'mobile' ? 'Mobile' : 'Workshop'} ${bookingKind === 'confirmed_appointment' ? 'Booking' : 'Request'}: ${bookingReference}`,
      body: `${input.customerName} — ${input.selectedServiceTitle} (${resolvedDate ?? 'Flexible'})`,
      severity: 'info',
      link_url: '/admin/services',
    }),
    customerId
      ? createCustomerNotification({
          customerId,
          eventType: 'service_booking_created',
          title:
            bookingKind === 'confirmed_appointment'
              ? `Appointment Confirmed (${bookingReference})`
              : `Booking Request Received (${bookingReference})`,
          body: `${input.selectedServiceTitle} (${input.channel === 'mobile' ? 'Mobile Workshop' : 'Chesterfield Workshop'})`,
          actionUrl: '/account/services',
          entityType: 'service_booking',
          entityId: String(inserted.id),
        })
      : Promise.resolve(),
    recordAuditLog({
      actorId: customerId,
      actorEmail: input.customerEmail.toLowerCase(),
      action: 'service_booking.created',
      entityType: 'service_booking',
      entityId: String(inserted.id),
      afterData: {
        booking_reference: bookingReference,
        channel: input.channel,
        booking_kind: bookingKind,
        status: initialStatus,
      },
      ipAddress: ip,
      userAgent: req.headers.get('user-agent'),
    }),
  ])

  await emailBooking(db, inserted, bookingKind === 'confirmed_appointment' ? 'confirmed' : 'received', true)

  return NextResponse.json({
    ok: true,
    booking: {
      id: inserted.id,
      bookingReference: inserted.booking_reference,
      channel: inserted.channel,
      bookingKind: inserted.booking_kind,
      status: inserted.status,
      requestedDate: inserted.requested_date,
      requestedWindow: inserted.requested_window,
      selectedServiceTitle: inserted.selected_service_title,
      travelSurchargeGbp: Number(inserted.travel_surcharge_gbp ?? 0),
    },
  })
}
