import type { SupabaseClient } from '@supabase/supabase-js'
import { isVatRegistered } from '@/config/legal'
import { queueEmails, type QueuedEmail } from './outbox'
import { backInStock, bookingEmails, enquiryReceived, formatDay, money, orderEmails, staffAlert } from './templates'

const staff = () => process.env.STAFF_ALERT_EMAIL?.trim()
const adminUrl = (path: string) => `${process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3000'}${path}`

/** Payment has been confirmed by Stripe. */
export async function emailOrderConfirmed(db: SupabaseClient, order: any) {
  await queueEmails(db, [
    {
      key: `order:${order.id}:confirmation`,
      template: 'order_confirmation',
      to: order.customer_email,
      content: orderEmails.confirmation(order, isVatRegistered()),
    },
    {
      key: `order:${order.id}:staff`,
      template: 'staff_order',
      to: staff(),
      content: staffAlert(
        `New order ${order.order_number}: ${money(order.total_gbp)}`,
        [['Customer', order.customer_name], ['Items', String((order.order_items ?? []).reduce((n: number, i: any) => n + i.qty_ordered, 0))]],
        adminUrl('/admin/orders')
      ),
    },
  ])
}

/** Paid, but the stock had gone. A person must refund or resolve it. */
export async function emailOrderNeedsReview(db: SupabaseClient, order: any) {
  await queueEmails(db, [
    {
      key: `order:${order.id}:needs_review`,
      template: 'staff_order_review',
      to: staff(),
      content: staffAlert(
        `Action needed: paid order ${order.order_number} has no stock`,
        [['Customer', order.customer_name], ['Paid', money(order.total_gbp)], ['What to do', 'Refund it, or find the stock and contact the customer']],
        adminUrl('/admin/orders')
      ),
    },
  ])
}

export async function emailOrderRefunded(db: SupabaseClient, order: any, refundedGbp: number) {
  await queueEmails(db, [
    {
      key: `order:${order.id}:refund:${Math.round(refundedGbp * 100)}`,
      template: 'order_refund',
      to: order.customer_email,
      content: orderEmails.refund(order, refundedGbp),
    },
  ])
}

export async function emailOrderDispatched(
  db: SupabaseClient,
  order: any,
  fulfilment: { id: string; carrier?: string | null; trackingNumber?: string | null; partial: boolean; lines: Array<[string, string]> }
) {
  await queueEmails(db, [
    {
      key: `fulfilment:${fulfilment.id}:dispatch`,
      template: 'order_dispatch',
      to: order.customer_email,
      content: orderEmails.dispatch(order, fulfilment),
    },
  ])
}

export async function emailOrderReady(db: SupabaseClient, order: any) {
  await queueEmails(db, [
    {
      key: `order:${order.id}:ready_to_collect`,
      template: 'order_ready',
      to: order.customer_email,
      content: orderEmails.readyToCollect(order),
    },
  ])
}

export type BookingEmailKind = keyof typeof bookingEmails

export async function emailBooking(db: SupabaseClient, booking: any, kind: BookingEmailKind, alertStaff = false) {
  // Dates and amounts are part of the key, so a changed appointment or estimate is a new event
  const detail =
    kind === 'confirmed' || kind === 'reminder'
      ? `:${booking.requested_date}:${booking.requested_window}`
      : kind === 'estimate'
        ? `:${booking.estimate_at}`
        : kind === 'message'
          ? `:${booking.message_id}`
          : ''
  const emails: QueuedEmail[] = [
    {
      key: `booking:${booking.id}:${kind}${detail}`,
      template: `booking_${kind}`,
      to: booking.customer_email,
      content: bookingEmails[kind](booking),
    },
  ]
  if (alertStaff) {
    emails.push({
      key: `booking:${booking.id}:staff`,
      template: 'staff_booking',
      to: staff(),
      content: staffAlert(
        `New ${booking.channel} booking ${booking.booking_reference}`,
        [
          ['Customer', booking.customer_name],
          ['Service', booking.selected_service_title],
          ['Date', formatDay(booking.requested_date)],
          ['Status', kind === 'confirmed' ? 'Confirmed' : 'Needs confirming'],
        ],
        adminUrl(`/admin/services/${booking.id}`)
      ),
    })
  }
  await queueEmails(db, emails)
}

export async function emailEnquiry(db: SupabaseClient, enquiry: { id: string; name: string; email: string; subject: string }) {
  await queueEmails(db, [
    { key: `enquiry:${enquiry.id}:received`, template: 'enquiry_received', to: enquiry.email, content: enquiryReceived() },
    {
      key: `enquiry:${enquiry.id}:staff`,
      template: 'staff_enquiry',
      to: staff(),
      content: staffAlert(
        `New enquiry: ${enquiry.subject}`,
        [['From', enquiry.name], ['Email', enquiry.email]],
        adminUrl('/admin')
      ),
    },
  ])
}

/** Reminds customers with a confirmed appointment tomorrow, by the date in the UK. */
export async function queueBookingReminders(db: SupabaseClient, now = new Date()): Promise<number> {
  const tomorrow = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(
    new Date(now.getTime() + 24 * 3600_000)
  )
  const { data, error } = await db
    .from('service_bookings')
    .select('*')
    .eq('requested_date', tomorrow)
    .eq('booking_kind', 'confirmed_appointment')
    .in('status', ['confirmed', 'rescheduled'])
  if (error) {
    console.error('[email] reminders failed', { message: error.message })
    return 0
  }
  for (const booking of data ?? []) await emailBooking(db, booking, 'reminder')
  return data?.length ?? 0
}

/** One reminder, months later, and only for customers who asked for it. */
export async function queueServiceReminders(db: SupabaseClient, now = new Date()): Promise<number> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now)
  const { data, error } = await db
    .from('service_bookings').select('*').lte('reminder_due_on', today).not('reminder_consent_at', 'is', null).limit(200)
  if (error) {
    console.error('[email] service reminders failed', { message: error.message })
    return 0
  }
  for (const booking of data ?? []) {
    await emailBooking(db, booking, 'service_due')
    await db.from('service_bookings').update({ reminder_due_on: null }).eq('id', booking.id)
  }
  return data?.length ?? 0
}

/** One email each when something is available again. The address is then deleted from the list. */
export async function queueStockAlerts(db: SupabaseClient): Promise<number> {
  const { data, error } = await db.rpc('stock_alerts_due', { p_limit: 100 })
  if (error) {
    console.error('[email] stock alerts failed', { message: error.message })
    return 0
  }
  const alerts = (data ?? []) as any[]
  if (alerts.length === 0) return 0
  const saved = await queueEmails(db, alerts.map((alert) => ({ key: `stock_alert:${alert.id}`, template: 'back_in_stock', to: alert.email, content: backInStock(alert) })))
  if (!saved) return 0
  await db.from('back_in_stock_subscriptions').delete().in('id', alerts.map((alert) => alert.id))
  return alerts.length
}
