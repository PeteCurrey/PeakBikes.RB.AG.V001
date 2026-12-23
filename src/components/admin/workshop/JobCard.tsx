'use client'

import React, { useState } from 'react'
import { PhotoUpload, type UploadedPhoto } from '@/components/services/PhotoUpload'
import { SlotPicker } from '@/components/services/SlotPicker'
import { Link } from '@/lib/next-link'
import { bikeTypeLabel, formatSlotDay, formatSlotTime, gbp, isClosed, JOB_STAGES, staffStatusLabel } from '@/lib/services/shared'
import { Notice } from './Notice'
import { useWorkshopAction } from './useWorkshopAction'

const card = 'rounded border border-line bg-white p-5'
const LINE_STATUS: Record<string, string> = { draft: 'Not sent', proposed: 'Waiting for the customer', agreed: 'Agreed when booked', approved: 'Approved', declined: 'Declined', removed: 'Removed' }

function Photos({ paths, photos, label }: { paths: string[]; photos: Record<string, string>; label: string }) {
  const urls = paths.map((path) => photos[path]).filter(Boolean)
  if (urls.length === 0) return null
  return <div className="mt-2 flex flex-wrap gap-2">{urls.map((url, i) => <a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${label} ${i + 1}`} className="h-20 w-20 rounded border border-line object-cover" /></a>)}</div>
}

interface JobCardProps {
  job: any; money: { total: number; due: number; paid: number }; mechanics: { id: string; name: string }[]; services: any[]; events: any[]
  slots: string[]; bought: { orderNumber: string; parts: { id: string; name: string; qty: number; fit: boolean; arrived: boolean; leadTimeDays: number | null }[] } | null
  parts: { id: string; sku: string; name: string; priceGbp: number; stock: number }[]; partQuery: string; photos: Record<string, string>
}

export function JobCard({ job, money, mechanics, services, events, slots, bought, parts, partQuery, photos }: JobCardProps) {
  const { run, busy, notice } = useWorkshopAction()
  const [checkIn, setCheckIn] = useState<UploadedPhoto[]>(job.check_in_photo_paths.map((path: string) => ({ path, preview: photos[path] ?? '' })))
  const [linePhotos, setLinePhotos] = useState<UploadedPhoto[]>([])
  const [slot, setSlot] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const act = (action: string, extra: object = {}, done?: string) => run({ action, jobId: job.id, ...extra }, done)
  const closed = isClosed(job.status)
  const lines = job.workshop_job_lines.filter((line: any) => line.status !== 'removed')
  const drafts = lines.filter((line: any) => line.status === 'draft')
  const stages = JOB_STAGES.filter((stage) => stage !== 'awaiting_approval' && stage !== job.status)

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/services" className="inline-flex min-h-[44px] items-center text-sm font-medium text-ink underline underline-offset-4">Back to the day</Link>
        <h1 className="text-2xl font-medium text-ink">{job.customer_name}: {job.selected_service_title}</h1>
        <p className="text-body">{job.booking_reference}, {staffStatusLabel(job.status).toLowerCase()}</p>
      </div>
      <Notice notice={notice} />
      {job.refund_due_gbp && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-red-700 bg-white p-4">
          <p className="text-red-700">Refund {gbp(Number(job.refund_due_gbp))}: this work was paid for online, then cancelled. Make the refund from the order.</p>
          <button className="btn btn-secondary" disabled={busy} onClick={() => act('refund_done', {}, 'Marked as refunded.')}>I have refunded it</button>
        </div>
      )}

      {!closed && job.status !== 'pending_payment' && (
        <section className={card}>
          <h2 className="mb-3 text-lg font-medium text-ink">Move the job on</h2>
          <div className="flex flex-wrap gap-2">
            {['pending_review', 'rescheduled'].includes(job.status) && !job.starts_at && <button className="btn btn-primary" disabled={busy} onClick={() => act('stage', { stage: 'confirmed' }, 'Confirmed, and the customer has been emailed.')}>Confirm the date asked for</button>}
            {!['pending_review', 'rescheduled'].includes(job.status) && stages.map((stage) => <button key={stage} className="chip" disabled={busy} onClick={() => act('stage', { stage }, `Now ${staffStatusLabel(stage).toLowerCase()}.`)}>{staffStatusLabel(stage)}</button>)}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {bought && bought.parts.length > 0 && (
            <section className={card}>
              <h2 className="mb-1 text-lg font-medium text-ink">Bought with this booking</h2>
              <p className="mb-3 text-sm text-body">Order {bought.orderNumber}, paid online. These leave stock when you mark the job collected.</p>
              <ul className="divide-y divide-line">
                {bought.parts.map((part) => (
                  <li key={part.id} className="flex justify-between gap-4 py-2.5 text-ink">
                    <span>{part.qty} × {part.name}<span className="block text-sm text-muted">{part.fit ? 'To fit' : 'To hand over'}</span></span>
                    <span className={part.arrived ? 'text-brand-dark' : 'text-red-700'}>{part.arrived ? 'Here' : `On order${part.leadTimeDays === null ? '' : `, usually ${part.leadTimeDays} days`}`}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className={card}>
            <h2 className="mb-3 text-lg font-medium text-ink">Work and parts</h2>
            <ul className="divide-y divide-line">
              {lines.map((line: any) => (
                <li key={line.id} className="py-3 first:pt-0">
                  <div className="flex justify-between gap-4 text-ink">
                    <span>{line.qty > 1 && `${line.qty} × `}{line.description}
                      <span className="block text-sm text-muted">{[LINE_STATUS[line.status], line.decided_by && `by ${line.decided_by}, ${formatSlotDay(line.decided_at)}`, line.price_note, line.stock_taken_at && 'fitted', (line.paid_order_id || line.paid_in_shop_at) && 'paid'].filter(Boolean).join(', ')}</span>
                    </span>
                    <span className="font-medium">{line.unit_price_gbp === null ? 'No price' : gbp(Number(line.unit_price_gbp) * line.qty)}</span>
                  </div>
                  <Photos paths={line.photo_paths} photos={photos} label={line.description} />
                  {!closed && (
                    <div className="mt-2 flex flex-wrap items-end gap-2">
                      {line.status === 'draft' && (
                        <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void act('price_line', { lineId: line.id, priceGbp: Number(new FormData(e.currentTarget).get('price')) }, 'Price saved.') }}>
                          <div><label htmlFor={`lp-${line.id}`} className="field-label">Price each (£)</label><input id={`lp-${line.id}`} name="price" type="number" min={0} step="0.01" required defaultValue={line.unit_price_gbp ?? ''} className="field w-32" /></div>
                          <button className="btn btn-secondary" disabled={busy}>Save price</button>
                        </form>
                      )}
                      {line.line_type === 'part' && line.variant_id && ['agreed', 'approved'].includes(line.status) && !line.stock_taken_at && !line.paid_order_id && <button className="btn btn-secondary" disabled={busy} onClick={() => act('fit_part', { lineId: line.id }, 'Part fitted and taken from stock.')}>Fitted: take from stock</button>}
                      {!line.stock_taken_at && !line.paid_order_id && !line.paid_in_shop_at && !['declined'].includes(line.status) && <button className="btn btn-secondary" disabled={busy} onClick={() => act('remove_line', { lineId: line.id }, 'Line removed.')}>Remove<span className="sr-only"> {line.description}</span></button>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <dl className="mt-3 border-t border-line pt-3 text-ink">
              <div className="flex justify-between"><dt>Agreed</dt><dd>{gbp(money.total)}</dd></div>
              <div className="flex justify-between"><dt>Paid</dt><dd>{gbp(money.paid)}</dd></div>
              <div className="flex justify-between text-lg font-medium"><dt>To pay</dt><dd>{gbp(money.due)}</dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {drafts.length > 0 && !closed && <button className="btn btn-primary" disabled={busy} onClick={() => act('send_estimate', {}, 'Estimate sent. Do not start this work until the customer approves it.')}>Send estimate to approve</button>}
              {money.due > 0 && !closed && <button className="btn btn-secondary" disabled={busy} onClick={() => act('paid_in_shop', {}, 'Marked as paid.')}>{gbp(money.due)} paid in the shop</button>}
            </div>
          </section>

          {!closed && (
            <section className={card}>
              <h2 className="mb-1 text-lg font-medium text-ink">Add to the estimate</h2>
              <p className="mb-4 text-sm text-body">The customer must approve anything you add.</p>
              <form className="mb-4 flex flex-wrap items-end gap-2">
                <div className="grow"><label htmlFor="part-q" className="field-label">Find a part in stock</label><input id="part-q" name="part" className="field" defaultValue={partQuery} /></div>
                <button className="btn btn-secondary">Find</button>
              </form>
              {partQuery && parts.length === 0 && <p className="mb-4 text-body">No parts match. Add it by hand below.</p>}
              {parts.length > 0 && (
                <ul className="mb-5 divide-y divide-line border-y border-line">
                  {parts.map((part) => (
                    <li key={part.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-ink">
                      <span>{part.name}<span className="block text-sm text-muted">{part.sku}, {part.stock} in stock, {gbp(part.priceGbp)}</span></span>
                      <button className="btn btn-secondary" disabled={busy || part.stock < 1} onClick={() => act('add_line', { type: 'part', description: part.name, qty: 1, priceGbp: part.priceGbp, serviceId: null, variantId: part.id, photos: [] }, 'Part added.')}>Add<span className="sr-only"> {part.name}</span></button>
                    </li>
                  ))}
                </ul>
              )}
              <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
                e.preventDefault()
                const form = e.currentTarget
                const data = new FormData(form)
                const service = services.find((item) => item.name === data.get('description'))
                if (await act('add_line', { type: data.get('type'), description: data.get('description'), qty: Number(data.get('qty')), priceGbp: Number(data.get('price')), serviceId: service?.id ?? null, variantId: null, photos: linePhotos.map((photo) => photo.path) }, 'Line added.')) { form.reset(); setLinePhotos([]) }
              }}>
                <div className="sm:col-span-2"><label htmlFor="al-d" className="field-label">Job or part</label><input id="al-d" name="description" list="al-jobs" className="field" required maxLength={300} onChange={(e) => {
                  const service = services.find((item) => item.name === e.target.value)
                  const price = e.target.form?.elements.namedItem('price') as HTMLInputElement | null
                  if (service && price) price.value = String(Number(service.workshop_price_gbp))
                }} /><datalist id="al-jobs">{services.map((service) => <option key={service.id} value={service.name} />)}</datalist></div>
                <div><label htmlFor="al-t" className="field-label">Kind</label><select id="al-t" name="type" className="field"><option value="labour">Labour</option><option value="part">Part</option><option value="fee">Fee</option></select></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label htmlFor="al-q" className="field-label">Quantity</label><input id="al-q" name="qty" type="number" min={1} max={100} defaultValue={1} className="field" required /></div>
                  <div><label htmlFor="al-p" className="field-label">Price each (£)</label><input id="al-p" name="price" type="number" min={0} step="0.01" className="field" required /></div>
                </div>
                <div className="sm:col-span-2"><PhotoUpload photos={linePhotos} onChange={setLinePhotos} endpoint="/api/admin/workshop" label="Photos for the customer" /></div>
                <div><button className="btn btn-secondary" disabled={busy}>Add line</button></div>
              </form>
            </section>
          )}

          <form className={card} onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            void act('save_job', { mechanicId: form.get('mechanic') || null, checkInCondition: form.get('condition'), checkInPhotos: checkIn.map((photo) => photo.path), serviceNotes: form.get('notes'), workDone: form.get('done'), minutesSpent: Number(form.get('minutes') || 0) }, 'Job card saved.')
          }}>
            <h2 className="mb-4 text-lg font-medium text-ink">Job card</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="jc-m" className="field-label">Mechanic</label><select id="jc-m" name="mechanic" className="field" defaultValue={job.mechanic_id ?? ''}><option value="">Not assigned</option>{mechanics.map((mechanic) => <option key={mechanic.id} value={mechanic.id}>{mechanic.name}</option>)}</select></div>
              <div><label htmlFor="jc-t" className="field-label">Time spent (minutes)</label><input id="jc-t" name="minutes" type="number" min={0} className="field" defaultValue={job.minutes_spent ?? 0} /></div>
              <div className="sm:col-span-2"><label htmlFor="jc-c" className="field-label">Condition when it arrived (the customer sees this)</label><textarea id="jc-c" name="condition" rows={3} className="field" defaultValue={job.check_in_condition ?? ''} /></div>
              <div className="sm:col-span-2"><PhotoUpload photos={checkIn} onChange={setCheckIn} endpoint="/api/admin/workshop" max={12} label="Check-in photos" /></div>
              <div className="sm:col-span-2"><label htmlFor="jc-n" className="field-label">Staff notes (private)</label><textarea id="jc-n" name="notes" rows={3} className="field" defaultValue={job.service_notes ?? ''} /></div>
              <div className="sm:col-span-2"><label htmlFor="jc-w" className="field-label">What was done (the customer sees this)</label><textarea id="jc-w" name="done" rows={3} className="field" defaultValue={job.completed_work_summary ?? ''} /></div>
            </div>
            <button className="btn btn-primary mt-4" disabled={busy}>Save job card</button>
          </form>
        </div>

        <aside className="space-y-6">
          <section className={card}>
            <h2 className="mb-3 text-lg font-medium text-ink">Details</h2>
            <dl className="space-y-3 text-ink">
              <div><dt className="text-sm text-muted">When</dt><dd>{job.starts_at ? `${formatSlotDay(job.starts_at)} at ${formatSlotTime(job.starts_at)}` : job.requested_date ? `Asked for ${formatSlotDay(job.requested_date)}, ${job.requested_window ?? 'any time'}` : 'No date'}</dd></div>
              <div><dt className="text-sm text-muted">Bike</dt><dd>{[job.bike_manufacturer, job.bike_model].filter(Boolean).join(' ') || bikeTypeLabel(job.bike_type)}{job.motor_system && `, ${job.motor_system}`}</dd></div>
              <div><dt className="text-sm text-muted">Contact</dt><dd className="break-words">{job.customer_phone}<br />{job.customer_email}</dd></div>
              {job.channel === 'mobile' && <div><dt className="text-sm text-muted">Visit</dt><dd>{[job.service_address_line1, job.service_city, job.service_postcode].filter(Boolean).join(', ')}{job.parking_access_notes && <span className="block">{job.parking_access_notes}</span>}</dd></div>}
              {job.issue_description && <div><dt className="text-sm text-muted">Customer notes</dt><dd className="whitespace-pre-line">{job.issue_description}</dd></div>}
            </dl>
            <Photos paths={job.photo_paths} photos={photos} label="Customer photo" />
          </section>
          {slots.length > 0 && (
            <section className={card}>
              <h2 className="mb-3 text-lg font-medium text-ink">{job.starts_at ? 'Change the time' : 'Give it a time'}</h2>
              <SlotPicker slots={slots} value={slot} onChange={setSlot} />
              <button className="btn btn-secondary mt-3" disabled={busy || !slot} onClick={() => act('move', { startsAt: slot }, 'Time saved, and the customer has been emailed.')}>Save this time</button>
            </section>
          )}
          <section className={card}>
            <h2 className="mb-3 text-lg font-medium text-ink">Messages</h2>
            <ul className="space-y-3">{job.workshop_job_messages.map((message: any) => <li key={message.id} className="text-ink"><span className="text-sm text-muted">{message.sender === 'customer' ? job.customer_name : 'Workshop'}, {formatSlotDay(message.created_at, true)} {formatSlotTime(message.created_at)}</span><span className="block whitespace-pre-line break-words">{message.body}</span></li>)}</ul>
            <form className="mt-3" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; if (await act('message', { body: new FormData(form).get('body') }, 'Message sent.')) form.reset() }}>
              <label htmlFor="jc-msg" className="field-label">Message the customer</label><textarea id="jc-msg" name="body" rows={3} className="field" required maxLength={2000} /><button className="btn btn-secondary mt-2" disabled={busy}>Send</button>
            </form>
          </section>
          {!closed && (
            <section className={card}>
              {!cancelling ? <button className="btn btn-secondary" onClick={() => setCancelling(true)}>Cancel this job</button> : (
                <form onSubmit={async (e) => { e.preventDefault(); if (await act('cancel', { reason: new FormData(e.currentTarget).get('reason') }, 'Cancelled, and the customer has been emailed.')) setCancelling(false) }}>
                  <label htmlFor="jc-why" className="field-label">Why is it cancelled?</label><input id="jc-why" name="reason" className="field" required minLength={3} />
                  <div className="mt-3 flex gap-2"><button className="btn btn-primary" disabled={busy}>Cancel the job</button><button type="button" className="btn btn-secondary" onClick={() => setCancelling(false)}>Keep it</button></div>
                </form>
              )}
            </section>
          )}
          <section className={card}>
            <h2 className="mb-3 text-lg font-medium text-ink">History</h2>
            <ul className="space-y-2 text-sm text-body">{events.map((event) => <li key={event.id}>{formatSlotDay(event.created_at, true)} {formatSlotTime(event.created_at)}: {event.note}</li>)}</ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
