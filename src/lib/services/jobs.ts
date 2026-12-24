import crypto from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { generateServiceReference } from '@/lib/customer/bikes'
import { cancelUnpaidOrder, checkoutFingerprint, holdExpiry, openCheckoutSession, ORDER_COLUMNS } from '@/lib/checkout/session'
import { cancelOrderItems, fulfilOrderItems } from '@/lib/checkout/fulfil'
import { computeOrderVat } from '@/lib/checkout/vat'
import { emailBooking, type BookingEmailKind } from '@/lib/email/events'
import { getStripeServerClient, isStripeCheckoutConfigured } from '@/lib/payments/stripe-client'
import { signPhotos } from './photos'
import { canCustomerModifyBooking, isClosed, londonDate, type BookingStatus } from './shared'
import { getFreeSlots, getWorkshopSettings } from './slots'

const JOB = '*, workshop_job_lines ( * ), workshop_job_messages ( * )'
const byTime = (a: any, b: any) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : 1)
const round = (value: number) => Math.round(value * 100) / 100

export class JobError extends Error {
  constructor(message: string, readonly status = 409) {
    super(message)
  }
}

export async function findJob(db: SupabaseClient, key: { token: string } | { id: string }): Promise<any | null> {
  const [column, value] = 'token' in key ? ['access_token', key.token] : ['id', key.id]
  if (!/^[0-9a-f-]{36}$|^[0-9a-f]{64}$/.test(value)) return null
  const { data, error } = await db.from('service_bookings').select(JOB).eq(column, value).maybeSingle()
  if (error) throw new Error(`service_bookings: ${error.message}`)
  if (!data) return null
  data.workshop_job_lines.sort(byTime)
  data.workshop_job_messages.sort(byTime)
  return data
}

const isDue = (line: any) =>
  ['agreed', 'approved'].includes(line.status) && !line.paid_order_id && !line.paid_in_shop_at && Number(line.unit_price_gbp) > 0
const amount = (line: any) => round(Number(line.unit_price_gbp ?? 0) * line.qty)

export function jobMoney(job: any) {
  const agreed = job.workshop_job_lines.filter((line: any) => ['agreed', 'approved'].includes(line.status))
  const total = round(agreed.reduce((sum: number, line: any) => sum + amount(line), 0))
  const due = round(agreed.filter(isDue).reduce((sum: number, line: any) => sum + amount(line), 0))
  return { total, due, paid: round(total - due) }
}

/** The job as its owner may see it: no staff notes, no ids they do not need. */
export async function customerJob(db: SupabaseClient, job: any) {
  const lines = job.workshop_job_lines.filter((line: any) => line.status !== 'removed')
  const bought = await partsForJob(db, job)
  const photos = await signPhotos(db, [...job.photo_paths, ...job.check_in_photo_paths, ...lines.flatMap((line: any) => line.photo_paths)])
  const urls = (paths: string[]) => paths.map((path) => photos[path]).filter(Boolean)
  return {
    reference: job.booking_reference as string,
    status: job.status as BookingStatus,
    channel: job.channel as 'workshop' | 'mobile',
    title: job.selected_service_title as string,
    bike: (job.bike_manufacturer ? [job.bike_manufacturer, job.bike_model].filter(Boolean).join(' ') : null) as string | null,
    bikeType: job.bike_type as string,
    confirmed: job.booking_kind === 'confirmed_appointment',
    startsAt: job.starts_at as string | null,
    requestedDate: job.requested_date as string | null,
    requestedWindow: job.requested_window as string | null,
    address: job.channel === 'mobile' ? [job.service_address_line1, job.service_city, job.service_postcode].filter(Boolean).join(', ') : null,
    notes: job.issue_description as string,
    photos: urls(job.photo_paths),
    checkIn: job.checked_in_at ? { condition: job.check_in_condition as string | null, photos: urls(job.check_in_photo_paths) } : null,
    workDone: job.completed_work_summary as string | null,
    lines: lines
      // A price still being worked out is shown as such, never as zero
      .map((line: any) => ({
        id: line.id as string,
        type: line.line_type as 'labour' | 'part' | 'fee',
        description: line.description as string,
        qty: line.qty as number,
        amountGbp: line.unit_price_gbp === null ? null : amount(line),
        note: line.price_note as string | null,
        status: line.status as string,
        decidedAt: line.decided_at as string | null,
        decidedBy: line.decided_by as string | null,
        paid: Boolean(line.paid_order_id || line.paid_in_shop_at),
        photos: urls(line.photo_paths),
      })),
    money: jobMoney(job),
    bought: bought?.parts ?? [],
    messages: job.workshop_job_messages.map((m: any) => ({ id: m.id, sender: m.sender, body: m.body, at: m.created_at })),
    canChange: canCustomerModifyBooking(job.status),
    closed: isClosed(job.status),
  }
}
export type CustomerJob = Awaited<ReturnType<typeof customerJob>>

async function event(db: SupabaseClient, job: any, type: string, note: string, actor: 'customer' | 'admin' | 'system', actorId: string | null = null, status?: string) {
  await db.from('service_booking_events').insert({
    booking_id: job.id, event_type: type, previous_status: job.status, new_status: status ?? job.status, note, actor_type: actor, actor_id: actorId,
  })
}
const tellStaff = (db: SupabaseClient, job: any, title: string, body: string, severity = 'info') =>
  db.from('admin_notifications').insert({ title: `${title}: ${job.booking_reference}`, body, severity, action_url: `/admin/services/${job.id}` })

// --- What the customer can do --------------------------------------------------------------

export async function answerEstimate(db: SupabaseClient, job: any, approved: string[], declined: string[], name: string) {
  const { data, error } = await db.rpc('answer_job_lines', {
    p_booking_id: job.id, p_approved: approved, p_declined: declined, p_name: name,
  })
  if (error) throw new Error(error.message)
  if (!data) throw new JobError('This estimate has already been answered.')
  await tellStaff(db, job, 'Estimate answered', `${name} approved ${approved.length} and declined ${declined.length}.`)
}

export async function sendMessage(db: SupabaseClient, job: any, body: string, sender: 'customer' | 'workshop') {
  const { data, error } = await db.from('workshop_job_messages').insert({ booking_id: job.id, sender, body }).select('id').single()
  if (error) throw new Error(error.message)
  if (sender === 'customer') await tellStaff(db, job, 'Message from customer', body.slice(0, 140))
  else await emailBooking(db, { ...job, message: body, message_id: data.id }, 'message')
}

/** Frees the slot. Anything already paid is flagged for staff to refund; nothing is refunded here. */
export async function cancelJob(db: SupabaseClient, job: any, actor: 'customer' | 'admin', reason: string, actorId: string | null = null) {
  if (actor === 'customer' && !canCustomerModifyBooking(job.status)) {
    throw new JobError('Work has started, so please message us to change this booking.')
  }
  if (isClosed(job.status) || job.status === 'pending_payment') throw new JobError('This booking cannot be cancelled.')
  const paidOnline = round(job.workshop_job_lines.filter((line: any) => line.paid_order_id).reduce((sum: number, line: any) => sum + amount(line), 0))
  const { data, error } = await db.from('service_bookings').update({
    status: 'cancelled', cancellation_reason: reason, cancelled_at: new Date().toISOString(),
    refund_due_gbp: paidOnline || null, updated_at: new Date().toISOString(),
  }).eq('id', job.id).eq('status', job.status).select('*').maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new JobError('This booking has just changed. Please refresh the page.')
  await event(db, job, 'cancelled', reason, actor, actorId, 'cancelled')
  // Bought with a part: the part stays theirs to collect, and only the fitting comes off the order
  if (job.order_id) {
    const { data: order } = await db.from('orders').select('status, order_items ( id, line_kind, cancelled_at )').eq('id', job.order_id).maybeSingle()
    const fitting = (order?.order_items ?? []).filter((item: any) => item.line_kind === 'fitting' && !item.cancelled_at).map((item: any) => item.id)
    if (fitting.length > 0 && ['confirmed', 'partially_fulfilled'].includes(order!.status)) await cancelOrderItems(db, job.order_id, fitting, actorId)
  }
  if (paidOnline > 0) await tellStaff(db, job, 'Refund due', `£${paidOnline.toFixed(2)} was paid for this cancelled work.`, 'warning')
  else if (actor === 'customer') await tellStaff(db, job, 'Booking cancelled', `${job.customer_name}: ${job.selected_service_title}`)
  await emailBooking(db, data, 'cancelled')
}

export async function moveJob(
  db: SupabaseClient, job: any, to: { startsAt: string } | { date: string; window: string }, actor: 'customer' | 'admin', actorId: string | null = null
) {
  if (!canCustomerModifyBooking(job.status)) throw new JobError('This booking can no longer be moved online. Please message us.')
  if ('startsAt' in to) {
    const ready = actor === 'customer' ? await partsReadyFrom(db, job) : londonDate()
    if (ready === null || londonDate(new Date(to.startsAt)) < ready) throw new JobError('Your parts will not be here by then. Please choose a later time.')
    const { error } = await db.rpc('take_workshop_slot', { p_booking_id: job.id, p_starts_at: to.startsAt })
    if (error) {
      if (/slot_taken|no_double_booking/.test(error.message)) throw new JobError('Someone has just taken that time. Please choose another.')
      throw new Error(error.message)
    }
    await db.from('service_bookings').update({ status: 'confirmed', updated_at: new Date().toISOString() }).eq('id', job.id)
    await event(db, job, 'moved', `Moved to ${to.startsAt}`, actor, actorId, 'confirmed')
    const moved = await findJob(db, { id: job.id })
    await emailBooking(db, moved, 'confirmed')
    if (actor === 'customer') await tellStaff(db, job, 'Booking moved', `${job.customer_name}: ${moved.requested_date} ${moved.requested_window}`)
    return
  }
  if (to.date < londonDate()) throw new JobError('Choose a date in the future.', 400)
  await db.from('workshop_appointments').delete().eq('booking_id', job.id)
  const { error } = await db.from('service_bookings').update({
    status: 'rescheduled', booking_kind: 'booking_request', starts_at: null, requested_date: to.date, requested_window: to.window, updated_at: new Date().toISOString(),
  }).eq('id', job.id)
  if (error) throw new Error(error.message)
  await event(db, job, 'new_date_requested', `Asked for ${to.date}, ${to.window}`, actor, actorId, 'rescheduled')
  await tellStaff(db, job, 'New date requested', `${job.customer_name}: ${to.date}, ${to.window}`)
}

/** The first day a job can be done: today, or when its last supplier part is due. Null when that is not known. */
async function partsReadyFrom(db: SupabaseClient, job: any): Promise<string | null> {
  const order = job.order_id ? await jobOrder(db, job.order_id) : null
  const waiting = (order?.order_items ?? []).filter((item: any) => item.line_kind === 'product' && item.supply === 'supplier' && !item.cancelled_at)
  if (waiting.length === 0) return londonDate()
  if (waiting.some((item: any) => item.lead_time_days === null)) return null
  const { data: settings } = await db.from('shop_settings').select('supplier_buffer_days').eq('id', true).maybeSingle()
  const wait = Math.max(...waiting.map((item: any) => item.lead_time_days)) + (settings?.supplier_buffer_days ?? 1)
  const due = londonDate(new Date(new Date(order.confirmed_at ?? order.created_at).getTime() + wait * 86_400_000))
  return due > londonDate() ? due : londonDate()
}

export async function slotsToMove(db: SupabaseClient, job: any): Promise<string[]> {
  if (!canCustomerModifyBooking(job.status) || !job.work_minutes) return []
  const from = await partsReadyFrom(db, job)
  if (from === null) return []
  const settings = await getWorkshopSettings(db)
  const { data: free } = await db.from('workshop_appointments').select('is_free_check').eq('booking_id', job.id).maybeSingle()
  return getFreeSlots(db, {
    channel: job.channel, areaId: job.area_id, days: settings.horizonDays, from,
    quote: { minutes: job.work_minutes, lines: free?.is_free_check ? [{ priceType: 'free' } as any] : [] },
  })
}

/** Opens a card payment for whatever is agreed and unpaid. Repeating it carries on with the same one. */
export async function payJobBalance(db: SupabaseClient, job: any): Promise<string> {
  const due = job.workshop_job_lines.filter(isDue)
  if (due.length === 0) throw new JobError('There is nothing to pay.')
  if (!isClosed(job.status) && job.workshop_job_lines.some((line: any) => line.status === 'proposed')) {
    throw new JobError('Please answer the estimate before you pay.')
  }
  const stripe = isStripeCheckoutConfigured().configured ? getStripeServerClient() : null
  if (!stripe) throw new JobError('Online payment is not available at the moment. You can pay when you collect.', 503)

  const total = round(due.reduce((sum: number, line: any) => sum + amount(line), 0))
  if (total < 0.3) throw new JobError('This amount is too small to pay online.')
  const scope = `job:${job.id}:`
  const fingerprint = scope + checkoutFingerprint(due.map((line: any) => [line.id, amount(line)]))
  const returnPath = `/workshop/job/${job.access_token}?paid=1`

  const { data: waiting } = await db.from('orders').select(`${ORDER_COLUMNS}, order_items ( booking_id )`)
    .eq('customer_email', job.customer_email).eq('status', 'pending_payment')
  for (const order of (waiting ?? []).filter((row: any) => row.checkout_fingerprint?.startsWith(scope))) {
    const session = order.stripe_checkout_session_id ? await stripe.checkout.sessions.retrieve(order.stripe_checkout_session_id) : null
    if (session?.status === 'complete') throw new JobError('Your payment is being processed. Refresh this page in a moment.')
    if (session?.status === 'open' && order.checkout_fingerprint === fingerprint && session.client_secret) return session.client_secret
    if (session?.status === 'open') await stripe.checkout.sessions.expire(session.id)
    await cancelUnpaidOrder(db, order.id, 'checkout_replaced')
  }

  const vat = computeOrderVat(due.map((line: any) => ({ grossGbp: amount(line), taxRate: 0.2 })), 0, 0)
  const { data, error } = await db.rpc('create_checkout_order', {
    p_order: {
      idempotency_key: crypto.randomUUID(), checkout_fingerprint: fingerprint, customer_id: job.customer_id,
      customer_email: job.customer_email, customer_name: job.customer_name, customer_phone: job.customer_phone,
      shipping_address: {}, subtotal_gbp: total, discount_total_gbp: 0, shipping_total_gbp: 0, vat_total_gbp: vat.totalVatGbp,
      total_gbp: total, reservation_expires_at: holdExpiry(), delivery_method: 'none',
    },
    p_lines: due.map((line: any, i: number) => ({
      line_kind: 'workshop', job_line_id: line.id, service_id: line.service_id, product_name: line.description,
      variant_title: `Booking ${job.booking_reference}`, sku: 'WORKSHOP', unit_price_gbp: Number(line.unit_price_gbp), tax_rate: 0.2,
      vat_amount_gbp: vat.lineVatGbp[i], discount_amount_gbp: 0, line_total_gbp: amount(line), qty_ordered: line.qty,
    })),
  })
  if (error) throw new Error(error.message)
  const order: any = Array.isArray(data) ? data[0] : data
  try {
    return (await openCheckoutSession(db, stripe, order, returnPath)).clientSecret
  } catch (cause: any) {
    console.error('[jobs] payment failed to open', { orderId: order.id, message: cause?.message })
    await cancelUnpaidOrder(db, order.id, 'checkout_session_failed').catch(() => null)
    throw new JobError('We could not reach our payment provider. You have not been charged. Please try again.', 502)
  }
}

// --- What staff can do ---------------------------------------------------------------------

const STAGE_EMAIL: Partial<Record<BookingStatus, BookingEmailKind>> = { awaiting_parts: 'awaiting_parts', ready_to_collect: 'ready' }

export async function setStage(db: SupabaseClient, job: any, stage: BookingStatus, actorId: string) {
  if (['cancelled', 'rejected', 'pending_payment', 'rescheduled'].includes(stage)) throw new JobError('Use the cancel or move button for that.', 400)
  if (isClosed(job.status) || job.status === 'pending_payment') throw new JobError('This job is closed.')
  const lines = job.workshop_job_lines
  if (stage === 'awaiting_approval') throw new JobError('Send the estimate to the customer instead.', 400)
  if (['ready_to_collect', 'collected', 'completed'].includes(stage)) {
    if (lines.some((line: any) => line.status === 'proposed')) throw new JobError('The customer has not answered the estimate yet.')
    if (lines.some((line: any) => line.status === 'draft')) throw new JobError('Send or remove the unfinished lines first.')
    if (lines.some((line: any) => line.line_type === 'part' && line.variant_id && ['agreed', 'approved'].includes(line.status) && !line.stock_taken_at && !line.paid_order_id)) {
      throw new JobError('Mark each stocked part as fitted first, so the shop stock is right.')
    }
    if (!job.completed_work_summary) throw new JobError('Write what was done first. The customer sees this.')
  }
  const finishing = stage === 'collected' || stage === 'completed'
  if (finishing && jobMoney(job).due > 0) throw new JobError('There is still money to pay. Take the payment, then mark it as paid.')

  const order = finishing && job.order_id ? await jobOrder(db, job.order_id) : null
  const late = order?.order_items.find((item: any) => item.service_id && item.line_kind === 'product' && !item.cancelled_at && item.supply === 'supplier')
  if (late) throw new JobError(`${late.product_name} has not been booked in from the supplier yet. Do that first, so the stock is right.`)

  const change: Record<string, unknown> = { status: stage, updated_at: new Date().toISOString() }
  if (stage === 'confirmed') change.booking_kind = 'confirmed_appointment'
  if (stage === 'checked_in' && !job.checked_in_at) change.checked_in_at = new Date().toISOString()
  if (finishing) {
    change.finished_at = new Date().toISOString()
    if (job.reminder_consent_at) {
      const due = new Date()
      due.setMonth(due.getMonth() + (await getWorkshopSettings(db)).serviceReminderMonths)
      change.reminder_due_on = londonDate(due)
    }
  }
  const { data, error } = await db.from('service_bookings').update(change).eq('id', job.id).eq('status', job.status).select('*').maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new JobError('Someone else has just changed this job. Please refresh.')
  if (finishing) {
    await recordHistory(db, { ...job, ...data, order }, actorId)
    // The customer takes the parts home with the bike, so their order is complete too
    const ready = (order?.order_items ?? []).filter((item: any) => !item.cancelled_at && item.supply === 'stock' && item.qty_fulfilled < item.qty_ordered)
    if (ready.length > 0 && ['confirmed', 'partially_fulfilled'].includes(order!.status)) {
      await fulfilOrderItems(db, order, ready.map((item: any) => ({ orderItemId: item.id, qtyToFulfil: item.qty_ordered })), actorId, { notes: `Collected with ${job.booking_reference}` })
    }
  }
  await event(db, job, 'stage_changed', `Moved to ${stage}`, 'admin', actorId, stage)

  const mail = stage === 'confirmed' ? 'confirmed' : STAGE_EMAIL[stage]
  if (mail && !(mail === 'ready' && job.channel === 'mobile')) await emailBooking(db, data, mail)
}

const jobOrder = async (db: SupabaseClient, orderId: string): Promise<any | null> =>
  (await db.from('orders').select('*, order_items ( * )').eq('id', orderId).maybeSingle()).data

export interface JobPart { id: string; name: string; qty: number; fit: boolean; arrived: boolean; leadTimeDays: number | null }
/** The parts and bikes bought in the same order as this booking. */
export async function partsForJob(db: SupabaseClient, job: any): Promise<{ orderNumber: string; parts: JobPart[] } | null> {
  const order = job.order_id ? await jobOrder(db, job.order_id) : null
  if (!order) return null
  return {
    orderNumber: order.order_number,
    parts: order.order_items.filter((item: any) => item.line_kind === 'product' && !item.cancelled_at).map((item: any) => ({
      id: item.id, name: `${item.product_name}${item.variant_title && item.variant_title !== 'Default' ? ` (${item.variant_title})` : ''}`,
      qty: item.qty_ordered, fit: Boolean(item.service_id), arrived: item.supply === 'stock', leadTimeDays: item.lead_time_days,
    })),
  }
}

/** Adds the finished work to the saved bike's history, and its next reminder if they asked for one. */
async function recordHistory(db: SupabaseClient, job: any, actorId: string) {
  if (!job.bike_id || !job.customer_id || job.linked_service_record_id) return
  const done = job.workshop_job_lines.filter((line: any) => ['agreed', 'approved'].includes(line.status))
  const bought = (job.order?.order_items ?? []).filter((item: any) => item.service_id && item.line_kind === 'product' && !item.cancelled_at)
  const parts = [
    ...done.filter((line: any) => line.line_type === 'part').map((line: any) => `${line.qty} × ${line.description}`),
    ...bought.map((item: any) => `${item.qty_ordered} × ${item.product_name}`),
  ].join(', ')
  const { data: record, error } = await db.from('bike_service_records').insert({
    service_reference: generateServiceReference(), bike_id: job.bike_id, customer_id: job.customer_id, service_date: londonDate(),
    service_type: job.selected_service_title, service_provider: job.channel === 'mobile' ? 'Peak Bikes mobile service' : 'Peak Bikes workshop',
    work_performed: job.completed_work_summary, parts_replaced: parts || null, verification_status: 'admin_verified',
    recorded_by_type: 'admin', recorded_by_id: actorId, verified_by: actorId, verified_at: new Date().toISOString(),
  }).select('id').single()
  if (error) throw new Error(`bike_service_records: ${error.message}`)
  await db.from('service_bookings').update({ linked_service_record_id: record.id }).eq('id', job.id)
  if (job.reminder_due_on) {
    await db.from('bike_maintenance_tasks').insert({
      bike_id: job.bike_id, customer_id: job.customer_id, title: 'Next service', category: 'general',
      last_completed_at: londonDate(), next_due_at: job.reminder_due_on, status: 'upcoming',
    })
  }
}

/** Sends every draft line to the customer to approve. Work waits until they answer. */
export async function sendEstimate(db: SupabaseClient, job: any, actorId: string) {
  if (isClosed(job.status)) throw new JobError('This job is closed.')
  const drafts = job.workshop_job_lines.filter((line: any) => line.status === 'draft')
  if (drafts.length === 0) throw new JobError('Add a line to the estimate first.', 400)
  if (drafts.some((line: any) => line.unit_price_gbp === null)) throw new JobError('Give every line a price first.', 400)
  const now = new Date().toISOString()
  const { error } = await db.from('workshop_job_lines').update({ status: 'proposed', proposed_at: now }).eq('booking_id', job.id).eq('status', 'draft')
  if (error) throw new Error(error.message)
  const { data } = await db.from('service_bookings').update({ status: 'awaiting_approval', updated_at: now }).eq('id', job.id).select('*').single()
  await event(db, job, 'estimate_sent', `${drafts.length} lines sent to approve`, 'admin', actorId, 'awaiting_approval')
  await emailBooking(db, { ...data, estimate_at: now, estimate_lines: drafts.map((line: any) => [`${line.qty > 1 ? `${line.qty} × ` : ''}${line.description}`, amount(line)]) }, 'estimate')
}

export async function markPaidInShop(db: SupabaseClient, job: any, actorId: string) {
  const due = job.workshop_job_lines.filter(isDue)
  if (due.length === 0) throw new JobError('There is nothing left to pay.')
  const { error } = await db.from('workshop_job_lines').update({ paid_in_shop_at: new Date().toISOString() })
    .in('id', due.map((line: any) => line.id)).is('paid_order_id', null)
  if (error) throw new Error(error.message)
  await event(db, job, 'paid_in_shop', `£${jobMoney(job).due.toFixed(2)} taken in the shop`, 'admin', actorId)
}
