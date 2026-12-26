import { NextResponse } from 'next/server'
import { isMobileServiceLive, isWorkshopBookingOpen } from '@/config/facts'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { emailBooking } from '@/lib/email/events'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { serviceBookingCreateSchema } from '@/lib/services/booking-schema'
import { formatSlotDay, generateBookingReference, londonDate } from '@/lib/services/shared'
import { jobLines, prepareWork } from '@/lib/services/work'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const fail = (status: number, error: string, code?: string) => NextResponse.json({ ok: false, code, error }, { status })

export async function POST(req: Request) {
  const parsed = serviceBookingCreateSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? 'Check your booking details.')
  const input = parsed.data
  // A field people never see. Only a bot fills it in.
  if (input.website_hp?.trim()) return NextResponse.json({ ok: true, booking: null })

  const db = createSupabaseServiceClient()
  if (!db) return fail(503, 'Bookings are not available at the moment.')
  if (await isRateLimited(db, 'booking', getClientIp(req), 10, 600)) {
    return fail(429, 'Too many booking attempts. Please wait a few minutes and try again.')
  }
  if (input.channel === 'mobile' && !isMobileServiceLive()) {
    return fail(409, 'Mobile bookings are not open yet. You can book our workshop instead.', 'MOBILE_CLOSED')
  }

  if (input.channel === 'workshop' && !isWorkshopBookingOpen()) {
    return fail(409, 'Online booking is not open yet.', 'WORKSHOP_CLOSED')
  }

  const session = await getCustomerSessionContext()
  const customerId = session.status === 'authenticated' ? (session.customer?.id ?? null) : null
  if (input.bikeId) {
    const { data: bike } = customerId
      ? await db.from('customer_bikes').select('id').eq('id', input.bikeId).eq('customer_id', customerId).maybeSingle()
      : { data: null }
    if (!bike) return fail(403, 'We could not find that saved bike on your account.')
  }

  try {
    const work = await prepareWork(db, {
      channel: input.channel, services: input.services, postcode: input.servicePostcode, motorSystem: input.motorSystem,
    })
    if ('error' in work) return fail(work.status, work.error)
    if (input.startsAt && !work.bookable) {
      return fail(409, 'We need to confirm we can work on that motor system first. Please ask for a date instead.')
    }
    if (!input.startsAt && input.requestedDate! < londonDate()) return fail(400, 'Choose a date in the future.')

    const email = input.customerEmail.toLowerCase()
    const day = input.startsAt ? londonDate(new Date(input.startsAt)) : input.requestedDate!
    const guard = [input.channel, email, input.bikeId ?? `${input.bikeType} ${input.bikeName ?? ''}`.trim().toLowerCase(), work.quote.title, day].join('|')
    const { data: twin } = await db
      .from('service_bookings').select('booking_reference').eq('duplicate_guard_key', guard)
      .not('status', 'in', '(cancelled,completed,rejected,collected)').limit(1).maybeSingle()
    if (twin) return fail(409, `You already have this booked for ${formatSlotDay(day)}. Your reference is ${twin.booking_reference}.`)

    const { data: created, error } = await db.rpc('create_workshop_booking', {
      p_booking: {
        booking_reference: generateBookingReference(),
        channel: input.channel,
        status: input.startsAt ? 'confirmed' : 'pending_review',
        customer_id: customerId,
        customer_name: input.customerName,
        customer_email: email,
        customer_phone: input.customerPhone,
        bike_id: input.bikeId ?? null,
        bike_type: input.bikeType,
        bike_manufacturer: input.bikeName || null,
        motor_system: input.motorSystem || null,
        service_catalog_id: work.quote.lines[0].serviceId,
        selected_service_title: work.quote.title,
        issue_description: input.notes ?? '',
        photo_paths: input.photoPaths ?? [],
        requested_date: day,
        requested_window: input.requestedWindow ?? 'Any time',
        service_postcode: work.postcode,
        service_address_line1: input.serviceAddressLine1 || null,
        service_city: input.serviceCity || null,
        parking_access_notes: input.parkingAccessNotes || null,
        area_id: work.area?.id ?? null,
        travel_surcharge_gbp: work.area?.travelSurchargeGbp ?? 0,
        quoted_labour_gbp: work.quote.needsAssessment ? null : work.quote.labourGbp,
        work_minutes: work.quote.minutes,
        duplicate_guard_key: guard,
        reminder_consent_at: input.reminderConsent ? new Date().toISOString() : null,
      },
      p_lines: jobLines(work.quote, work.services),
      p_starts_at: input.startsAt ?? null,
    })
    if (error) {
      if (/slot_taken|workshop_no_double_booking/.test(error.message)) {
        return fail(409, 'Someone has just taken that time. Please choose another.', 'SLOT_TAKEN')
      }
      throw new Error(error.message)
    }
    const booking: any = Array.isArray(created) ? created[0] : created

    await db.from('admin_notifications').insert({
      title: `${input.startsAt ? 'New booking' : 'Booking request to confirm'}: ${booking.booking_reference}`,
      body: `${input.customerName}: ${work.quote.title}, ${formatSlotDay(day)}`,
      severity: 'info',
      action_url: `/admin/services/${booking.id}`,
    })
    await emailBooking(db, booking, input.startsAt ? 'confirmed' : 'received', true)

    return NextResponse.json({
      ok: true,
      booking: {
        reference: booking.booking_reference,
        confirmed: Boolean(input.startsAt),
        startsAt: booking.starts_at,
        requestedDate: booking.requested_date,
        requestedWindow: booking.requested_window,
        title: booking.selected_service_title,
        jobPath: `/workshop/job/${booking.access_token}`,
      },
    })
  } catch (error: any) {
    console.error('[services/bookings]', { message: error?.message })
    return fail(500, 'We could not save your booking. Please try again.')
  }
}
