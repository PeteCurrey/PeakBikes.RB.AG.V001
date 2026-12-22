import { NextResponse } from 'next/server'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { createCustomerNotification } from '@/lib/customer/notifications'
import { recordAuditLog } from '@/lib/admin/audit'
import { canCustomerModifyBooking, customerBookingActionSchema } from '@/lib/services/bookings'

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { customer } = await requireCustomerSession()

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const parsed = customerBookingActionSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid booking update.' },
      { status: 400 }
    )
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 })
  }

  const { data: booking } = await db
    .from('service_bookings')
    .select('*')
    .eq('id', id)
    .eq('customer_id', customer.id)
    .maybeSingle()

  if (!booking) {
    return NextResponse.json({ ok: false, error: 'Booking not found.' }, { status: 404 })
  }

  if (!canCustomerModifyBooking(booking.status)) {
    return NextResponse.json(
      { ok: false, error: `Bookings in "${booking.status}" status cannot be modified online.` },
      { status: 409 }
    )
  }

  const input = parsed.data

  if (input.action === 'cancel') {
    if (booking.slot_id) {
      await db.rpc('release_service_slot', { p_slot_id: booking.slot_id })
    }

    const { error } = await db
      .from('service_bookings')
      .update({
        status: 'cancelled',
        cancellation_reason: input.reason?.trim() || 'Cancelled by customer',
        cancelled_at: new Date().toISOString(),
        slot_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', booking.id)

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }

    await Promise.all([
      db.from('service_booking_events').insert({
        booking_id: booking.id,
        event_type: 'cancelled',
        previous_status: booking.status,
        new_status: 'cancelled',
        note: input.reason?.trim() || 'Cancelled by customer via account portal.',
        actor_type: 'customer',
        actor_id: customer.id,
      }),
      createCustomerNotification({
        customerId: customer.id,
        eventType: 'service_booking_cancelled',
        title: `Booking Cancelled (${booking.booking_reference})`,
        body: `Your ${booking.channel} booking for ${booking.selected_service_title} has been cancelled.`,
        actionUrl: '/account/services',
        entityType: 'service_booking',
        entityId: booking.id,
      }),
      recordAuditLog({
        actorId: customer.id,
        actorEmail: customer.email,
        action: 'service_booking.cancelled',
        entityType: 'service_booking',
        entityId: booking.id,
        beforeData: { status: booking.status },
        afterData: { status: 'cancelled' },
      }),
    ])

    return NextResponse.json({ ok: true, status: 'cancelled' })
  }

  // Reschedule request
  if (!input.requestedDate) {
    return NextResponse.json(
      { ok: false, error: 'Please provide a new preferred date to reschedule.' },
      { status: 400 }
    )
  }

  if (booking.slot_id) {
    await db.rpc('release_service_slot', { p_slot_id: booking.slot_id })
  }

  const { error } = await db
    .from('service_bookings')
    .update({
      status: 'rescheduled',
      booking_kind: 'booking_request',
      slot_id: null,
      requested_date: input.requestedDate,
      requested_window: input.requestedWindow?.trim() || booking.requested_window,
      updated_at: new Date().toISOString(),
    })
    .eq('id', booking.id)

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  await Promise.all([
    db.from('service_booking_events').insert({
      booking_id: booking.id,
      event_type: 'reschedule_requested',
      previous_status: booking.status,
      new_status: 'rescheduled',
      note: `Reschedule requested for ${input.requestedDate} (${input.requestedWindow || 'Flexible'}).`,
      actor_type: 'customer',
      actor_id: customer.id,
    }),
    recordAuditLog({
      actorId: customer.id,
      actorEmail: customer.email,
      action: 'service_booking.rescheduled',
      entityType: 'service_booking',
      entityId: booking.id,
      beforeData: { status: booking.status, requested_date: booking.requested_date },
      afterData: { status: 'rescheduled', requested_date: input.requestedDate },
    }),
  ])

  return NextResponse.json({ ok: true, status: 'rescheduled' })
}
