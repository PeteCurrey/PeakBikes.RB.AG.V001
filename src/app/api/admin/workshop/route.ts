import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAuditLog } from '@/lib/admin/audit'
import { AdminAuthorizationError, requireAdminSession } from '@/lib/admin/auth'
import type { PermissionKey } from '@/lib/admin/permissions'
import { cancelJob, findJob, JobError, markPaidInShop, moveJob, sendEstimate, sendMessage, setStage } from '@/lib/services/jobs'
import { savePhoto } from '@/lib/services/photos'
import { BOOKING_STATUSES, PHOTO_PATH } from '@/lib/services/shared'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const id = z.string().uuid()
const time = z.string().regex(/^\d{2}:\d{2}$/)
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const money = z.number().min(0).max(100_000)
const text = (max: number) => z.string().trim().max(max)
const photos = z.array(z.string().regex(PHOTO_PATH)).max(12)

const jobActions = [
  z.object({ action: z.literal('stage'), jobId: id, stage: z.enum(BOOKING_STATUSES) }),
  z.object({
    action: z.literal('save_job'), jobId: id, mechanicId: id.nullable(), checkInCondition: text(3000), checkInPhotos: photos,
    serviceNotes: text(5000), workDone: text(3000), minutesSpent: z.number().int().min(0).max(100_000),
  }),
  z.object({
    action: z.literal('add_line'), jobId: id, type: z.enum(['labour', 'part', 'fee']), description: text(300).min(1, 'Describe the line.'),
    qty: z.number().int().min(1).max(100), priceGbp: money, serviceId: id.nullable(), variantId: id.nullable(), photos,
  }),
  z.object({ action: z.literal('price_line'), jobId: id, lineId: id, priceGbp: money }),
  z.object({ action: z.literal('remove_line'), jobId: id, lineId: id }),
  z.object({ action: z.literal('fit_part'), jobId: id, lineId: id }),
  z.object({ action: z.literal('send_estimate'), jobId: id }),
  z.object({ action: z.literal('message'), jobId: id, body: text(2000).min(1, 'Write a message first.') }),
  z.object({ action: z.literal('paid_in_shop'), jobId: id }),
  z.object({ action: z.literal('cancel'), jobId: id, reason: text(500).min(3, 'Say why.') }),
  z.object({ action: z.literal('move'), jobId: id, startsAt: z.string().datetime({ offset: true }) }),
  z.object({ action: z.literal('refund_done'), jobId: id }),
] as const

const setupActions = [
  z.object({
    action: z.literal('settings'), handover_minutes: z.number().int().min(0).max(120), slot_step_minutes: z.union([z.literal(15), z.literal(30), z.literal(60)]),
    free_checks_per_day: z.number().int().min(0).max(50), notice_hours: z.number().int().min(0).max(720), horizon_days: z.number().int().min(1).max(180),
    assessment_minutes: z.number().int().min(5).max(480), travel_minutes: z.number().int().min(0).max(240), service_reminder_months: z.number().int().min(1).max(36),
  }),
  z.object({ action: z.literal('hours'), hours: z.array(z.object({ weekday: z.number().int().min(0).max(6), opens: time, closes: time })).max(7) }),
  z.object({ action: z.literal('mechanic'), id: id.nullable(), name: text(120).min(2, 'Enter a name.'), active: z.boolean() }),
  z.object({
    action: z.literal('shifts'), mechanicId: id,
    shifts: z.array(z.object({ channel: z.enum(['workshop', 'mobile']), weekday: z.number().int().min(0).max(6), starts_at: time, ends_at: time })).max(21),
  }),
  z.object({ action: z.literal('closure'), startsOn: day, endsOn: day, mechanicId: id.nullable(), reason: text(200) }),
  z.object({ action: z.literal('remove_closure'), id }),
  z.object({ action: z.literal('ebike_systems'), names: z.array(text(80).min(1)).max(60) }),
  z.object({
    action: z.literal('service'), id, name: text(200).min(2), summary: text(500), price: money, priceType: z.enum(['fixed', 'from', 'free', 'hourly']),
    minMinutes: z.number().int().positive().nullable(), maxMinutes: z.number().int().positive().nullable(),
    bookingMode: z.enum(['instant', 'assessment_first', 'hidden_duplicate', 'hidden_until_capability_confirmed', 'staff_only']),
    included: z.array(text(300)).max(30), extra: z.array(text(300)).max(30), symptoms: text(500), mobile: z.boolean(),
  }),
  z.object({
    action: z.literal('area'), id, travelSurchargeGbp: money, minimumGbp: money.nullable(), travelMinutes: z.number().int().min(0).max(240).nullable(), active: z.boolean(),
  }),
] as const

const schema = z.discriminatedUnion('action', [...jobActions, ...setupActions])
const SETUP = new Set<string>(setupActions.map((action) => action.shape.action.value))
const PERMISSION: Record<string, PermissionKey> = { service: 'products:write' }

/** Throws on a failed write, so nothing is ever reported as saved when it was not. */
function ok<T>(result: { data?: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

export async function POST(req: Request) {
  try {
    if (req.headers.get('content-type')?.startsWith('multipart/form-data')) {
      await requireAdminSession('orders:fulfil')
      const db = createSupabaseServiceClient()
      if (!db) return NextResponse.json({ ok: false, error: 'Supabase is not configured.' }, { status: 503 })
      const saved = await savePhoto(db, (await req.formData()).get('photo'), { video: true })
      return NextResponse.json({ ok: !('error' in saved), ...saved }, { status: 'error' in saved ? 400 : 201 })
    }

    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? 'Check the details.' }, { status: 400 })
    const input = parsed.data
    const { profile } = await requireAdminSession(PERMISSION[input.action] ?? (SETUP.has(input.action) ? 'settings:manage' : 'orders:fulfil'))
    const db = createSupabaseServiceClient()
    if (!db) return NextResponse.json({ ok: false, error: 'Supabase is not configured.' }, { status: 503 })

    if ('jobId' in input) {
      const job = await findJob(db, { id: input.jobId })
      if (!job) return NextResponse.json({ ok: false, error: 'Job not found.' }, { status: 404 })
      const line = 'lineId' in input ? job.workshop_job_lines.find((row: any) => row.id === input.lineId) : null
      if ('lineId' in input && !line) throw new JobError('That line is not on this job.', 404)

      switch (input.action) {
        case 'stage': await setStage(db, job, input.stage, profile.id); break
        case 'save_job':
          ok(await db.from('service_bookings').update({
            mechanic_id: input.mechanicId, check_in_condition: input.checkInCondition || null, check_in_photo_paths: input.checkInPhotos,
            service_notes: input.serviceNotes || null, completed_work_summary: input.workDone || null, minutes_spent: input.minutesSpent,
            updated_at: new Date().toISOString(),
          }).eq('id', job.id))
          break
        case 'add_line':
          if (['collected', 'completed', 'cancelled', 'rejected'].includes(job.status)) throw new JobError('This job is closed.')
          ok(await db.from('workshop_job_lines').insert({
            booking_id: job.id, line_type: input.type, description: input.description, qty: input.qty, unit_price_gbp: input.priceGbp,
            service_id: input.serviceId, variant_id: input.type === 'part' ? input.variantId : null, photo_paths: input.photos, status: 'draft',
          }))
          break
        case 'price_line':
          if (line.status !== 'draft') throw new JobError('Only a line that has not been sent can be priced.')
          ok(await db.from('workshop_job_lines').update({ unit_price_gbp: input.priceGbp }).eq('id', line.id).eq('status', 'draft'))
          break
        case 'remove_line':
          if (line.stock_taken_at || line.paid_order_id || line.paid_in_shop_at) throw new JobError('This line has been fitted or paid for.')
          ok(await db.from('workshop_job_lines').update({ status: 'removed' }).eq('id', line.id))
          break
        case 'fit_part': {
          const { error } = await db.rpc('take_job_part_stock', { p_line_id: line.id, p_actor_id: profile.id })
          if (error) {
            const known: Record<string, string> = {
              not_enough_stock: 'There is not enough of this part in stock.',
              part_not_approved: 'The customer has not approved this part.',
              not_a_stocked_part: 'This part is not linked to shop stock.',
            }
            const reason = Object.keys(known).find((key) => error.message.includes(key))
            if (reason) throw new JobError(known[reason])
            throw new Error(error.message)
          }
          break
        }
        case 'send_estimate': await sendEstimate(db, job, profile.id); break
        case 'message': await sendMessage(db, job, input.body, 'workshop'); break
        case 'paid_in_shop': await markPaidInShop(db, job, profile.id); break
        case 'cancel': await cancelJob(db, job, 'admin', input.reason, profile.id); break
        case 'move': await moveJob(db, job, { startsAt: input.startsAt }, 'admin', profile.id); break
        case 'refund_done': ok(await db.from('service_bookings').update({ refund_due_gbp: null }).eq('id', job.id)); break
      }
      await recordAuditLog({
        actorId: profile.id, actorEmail: profile.email, action: `workshop.${input.action}`, entityType: 'service_booking', entityId: job.id,
        beforeData: { status: job.status }, afterData: 'body' in input ? { sent: true } : input,
      })
      return NextResponse.json({ ok: true })
    }

    switch (input.action) {
      case 'settings': {
        const { action: _action, ...values } = input
        ok(await db.from('workshop_settings').update({ ...values, updated_at: new Date().toISOString() }).eq('id', true))
        break
      }
      case 'hours': {
        if (input.hours.some((row) => row.closes <= row.opens)) throw new JobError('Closing time must be after opening time.', 400)
        if (input.hours.length > 0) ok(await db.from('workshop_opening_hours').upsert(input.hours, { onConflict: 'weekday' }))
        const closed = [0, 1, 2, 3, 4, 5, 6].filter((weekday) => !input.hours.some((row) => row.weekday === weekday))
        if (closed.length > 0) ok(await db.from('workshop_opening_hours').delete().in('weekday', closed))
        break
      }
      case 'mechanic':
        if (input.id) ok(await db.from('workshop_mechanics').update({ name: input.name, is_active: input.active }).eq('id', input.id))
        else ok(await db.from('workshop_mechanics').insert({ name: input.name, is_active: input.active }))
        break
      case 'shifts':
        if (input.shifts.some((row) => row.ends_at <= row.starts_at)) throw new JobError('A shift must end after it starts.', 400)
        ok(await db.from('workshop_shifts').delete().eq('mechanic_id', input.mechanicId))
        if (input.shifts.length > 0) ok(await db.from('workshop_shifts').insert(input.shifts.map((row) => ({ ...row, mechanic_id: input.mechanicId }))))
        break
      case 'closure':
        if (input.endsOn < input.startsOn) throw new JobError('The last day must be on or after the first.', 400)
        ok(await db.from('workshop_closures').insert({ starts_on: input.startsOn, ends_on: input.endsOn, mechanic_id: input.mechanicId, reason: input.reason || null }))
        break
      case 'remove_closure': ok(await db.from('workshop_closures').delete().eq('id', input.id)); break
      case 'ebike_systems': {
        const names = [...new Set(input.names)]
        const current = ok<{ name: string }[]>(await db.from('workshop_ebike_systems').select('name'))
        const gone = current.map((row) => row.name).filter((name) => !names.includes(name))
        if (gone.length > 0) for (const name of gone) ok(await db.from('workshop_ebike_systems').delete().eq('name', name))
        const added = names.filter((name) => !current.some((row) => row.name === name))
        if (added.length > 0) ok(await db.from('workshop_ebike_systems').insert(added.map((name) => ({ name }))))
        break
      }
      case 'service':
        if (['instant', 'assessment_first'].includes(input.bookingMode) && !input.maxMinutes) throw new JobError('A job customers can book needs a time.', 400)
        ok(await db.from('service_catalog').update({
          name: input.name, short_description: input.summary, workshop_price_gbp: input.price, mobile_price_gbp: input.mobile ? input.price : null,
          price_type: input.priceType, pricing_mode: input.priceType === 'from' ? 'starting_from' : 'fixed', min_minutes: input.minMinutes,
          max_minutes: input.maxMinutes, estimated_duration_minutes: input.maxMinutes, booking_mode: input.bookingMode, is_price_confirmed: true,
          inclusions_json: input.included, exclusions_json: input.extra, symptoms_or_reasons: input.symptoms,
          operation_mode: input.mobile ? 'both' : 'workshop_only', mobile_capability_verified: input.mobile, updated_at: new Date().toISOString(),
        }).eq('id', input.id))
        break
      case 'area':
        ok(await db.from('mobile_service_areas').update({
          travel_surcharge_gbp: input.travelSurchargeGbp, minimum_booking_gbp: input.minimumGbp, travel_minutes: input.travelMinutes,
          is_active: input.active, updated_at: new Date().toISOString(),
        }).eq('id', input.id))
        break
    }
    await recordAuditLog({
      actorId: profile.id, actorEmail: profile.email, action: `workshop.${input.action}`, entityType: 'workshop_setup',
      entityId: 'id' in input && input.id ? input.id : input.action, afterData: input,
    })
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    if (error instanceof AdminAuthorizationError) return NextResponse.json({ ok: false, error: error.message, code: error.code }, { status: error.httpStatus })
    if (error instanceof JobError) return NextResponse.json({ ok: false, error: error.message }, { status: error.status })
    console.error('[admin/workshop]', { message: error?.message })
    return NextResponse.json({ ok: false, error: 'That did not save. Please try again.' }, { status: 500 })
  }
}
