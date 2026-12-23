'use client'

import React, { useEffect, useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js'
import { Check } from 'lucide-react'
import { PageHero } from '@/components/layout/PageHero'
import { SlotPicker } from './SlotPicker'
import { isValidStripePublishableKeyForMode } from '@/lib/payments/stripe-client'
import type { CustomerJob } from '@/lib/services/jobs'
import { bikeTypeLabel, formatSlotDay, formatSlotTime, gbp, londonDate, PREFERRED_WINDOWS, statusLabel } from '@/lib/services/shared'

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || ''
const stripePromise = isValidStripePublishableKeyForMode(publishableKey) ? loadStripe(publishableKey) : null

const JOURNEY = [
  { label: 'Booked', statuses: ['confirmed'] },
  { label: 'Checked in', statuses: ['checked_in', 'assessing', 'awaiting_approval'] },
  { label: 'Being worked on', statuses: ['awaiting_parts', 'in_progress', 'quality_check'] },
  { label: 'Ready', statuses: ['ready_to_collect'] },
  { label: 'Finished', statuses: ['collected', 'completed'] },
]

function Photos({ urls, label }: { urls: string[]; label: string }) {
  if (urls.length === 0) return null
  return (
    <ul className="mt-3 flex flex-wrap gap-3">
      {urls.map((url, i) => (
        <li key={url}><a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${label} ${i + 1}`} className="h-24 w-24 rounded border border-line object-cover" /></a></li>
      ))}
    </ul>
  )
}

function Panel({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return <section id={id} className="rounded border border-line bg-surface p-5 sm:p-7"><h2 className="mb-4 text-xl font-medium text-ink">{title}</h2>{children}</section>
}

export function JobPage({ token, initialJob, justPaid }: { token: string; initialJob: CustomerJob; justPaid: boolean }) {
  const [job, setJob] = useState(initialJob)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [answers, setAnswers] = useState<Record<string, 'yes' | 'no'>>({})
  const [moving, setMoving] = useState<{ slots: string[]; pick: string | null } | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const url = `/api/services/job/${token}`

  // Stripe tells us about the payment separately, a moment after the customer comes back
  const waiting = justPaid && job.money.due > 0
  useEffect(() => {
    if (!waiting) return
    let tries = 0
    const timer = setInterval(async () => {
      tries += 1
      const data = await fetch(url).then((res) => res.json()).catch(() => null)
      if (data?.job) setJob(data.job)
      if (tries >= 10) clearInterval(timer)
    }, 2000)
    return () => clearInterval(timer)
  }, [waiting, url])

  const act = async (body: object, done: string) => {
    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (data.job) setJob(data.job)
      if (!res.ok) { setNotice({ ok: false, text: data.error ?? 'Something went wrong. Please try again.' }); return null }
      if (done) setNotice({ ok: true, text: done })
      return data
    } catch {
      setNotice({ ok: false, text: 'We could not reach the workshop. Check your connection and try again.' })
      return null
    } finally {
      setBusy(false)
    }
  }

  const proposed = job.lines.filter((line) => line.status === 'proposed')
  const others = job.lines.filter((line) => line.status !== 'proposed')
  const step = JOURNEY.findIndex((item) => item.statuses.includes(job.status))
  const answered = proposed.length > 0 && proposed.every((line) => answers[line.id])
  const approvedTotal = proposed.reduce((sum, line) => sum + (answers[line.id] === 'yes' ? (line.amountGbp ?? 0) : 0), 0)
  const appointment = job.confirmed && job.startsAt
    ? `${formatSlotDay(job.startsAt)} at ${formatSlotTime(job.startsAt)}`
    : job.requestedDate ? `${formatSlotDay(job.requestedDate)}, ${job.requestedWindow ?? 'any time'} (not confirmed yet)` : 'To be agreed'

  return (
    <div className="pb-24">
      <PageHero title={statusLabel(job.status)} intro={`${job.title}. Booking ${job.reference}.`} crumbs={[{ label: 'Home', href: '/' }, { label: 'Workshop', href: '/services' }, { label: 'Your booking' }]} />
      <div className="wrap grid grid-cols-1 gap-6 pt-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
        <div className="space-y-6">
          {notice && <p role={notice.ok ? 'status' : 'alert'} className={`rounded border p-4 ${notice.ok ? 'border-brand bg-sage text-ink' : 'border-red-700 bg-surface text-red-700'}`}>{notice.text}</p>}
          {justPaid && !waiting && <p role="status" className="rounded border border-brand bg-sage p-4 text-ink">Thank you. Your payment has been received.</p>}
          {waiting && <p role="status" className="rounded border border-line bg-surface p-4 text-ink">We are confirming your payment. This can take a minute.</p>}

          {step >= 0 && (
            <ol className="grid grid-cols-5 gap-1.5" aria-label="Progress">
              {JOURNEY.map((item, i) => (
                <li key={item.label} aria-current={i === step ? 'step' : undefined} className={`border-t-4 pt-2 text-sm leading-tight ${i <= step ? 'border-brand text-ink' : 'border-line text-muted'} ${i === step ? 'font-medium' : ''}`}>{item.label}</li>
              ))}
            </ol>
          )}

          {proposed.length > 0 && (
            <Panel title="Your answer is needed" id="estimate">
              <p className="mb-5 text-body">We found some extra work. We will not do any of it unless you approve it.</p>
              <form onSubmit={async (e) => {
                e.preventDefault()
                const name = String(new FormData(e.currentTarget).get('name'))
                const pick = (answer: string) => proposed.filter((line) => answers[line.id] === answer).map((line) => line.id)
                if (await act({ action: 'answer', approved: pick('yes'), declined: pick('no'), name }, 'Thank you. We have your answer.')) setAnswers({})
              }}>
                <ul className="divide-y divide-line border-y border-line">
                  {proposed.map((line) => (
                    <li key={line.id} className="py-4">
                      <div className="flex justify-between gap-4 text-ink">
                        <span>{line.qty > 1 && `${line.qty} × `}{line.description}<span className="block text-sm text-muted">{line.type === 'part' ? 'Part' : line.type === 'fee' ? 'Fee' : 'Labour'}</span></span>
                        <span className="font-medium">{gbp(line.amountGbp ?? 0)}</span>
                      </div>
                      <Photos urls={line.photos} label={`Photo of ${line.description}`} />
                      <div className="mt-3 flex gap-2" role="group" aria-label={line.description}>
                        {([['yes', 'Approve'], ['no', 'Decline']] as const).map(([value, label]) => (
                          <button key={value} type="button" aria-pressed={answers[line.id] === value} onClick={() => setAnswers((now) => ({ ...now, [line.id]: value }))} className="chip">{label}<span className="sr-only"> {line.description}</span></button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-lg text-ink">You are approving <strong className="font-medium">{gbp(approvedTotal)}</strong></p>
                <label htmlFor="job-name" className="field-label mt-4">Your name</label>
                <input id="job-name" name="name" className="field" autoComplete="name" required minLength={2} />
                <button className="btn btn-primary mt-4" disabled={busy || !answered}>Send my answer</button>
                {!answered && <p className="mt-2 text-sm text-muted">Approve or decline every line first.</p>}
              </form>
            </Panel>
          )}

          {job.bought.length > 0 && (
            <Panel title="What you bought with this booking">
              <ul className="space-y-2 text-base text-ink">
                {job.bought.map((part) => (
                  <li key={part.id} className="flex justify-between gap-4">
                    <span>{part.qty} × {part.name}</span>
                    <span className="shrink-0 text-body">{part.arrived ? 'At the workshop' : 'On order'}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="Work and price">
            <ul className="divide-y divide-line">
              {others.map((line) => (
                <li key={line.id} className={`flex justify-between gap-4 py-3 first:pt-0 ${line.status === 'declined' ? 'text-muted' : 'text-ink'}`}>
                  <span>
                    {line.qty > 1 && `${line.qty} × `}{line.description}
                    {line.note && <span className="block text-sm text-brand-dark">{line.note}</span>}
                    {line.status === 'approved' && line.decidedAt && <span className="block text-sm text-muted">Approved by {line.decidedBy}, {formatSlotDay(line.decidedAt)}</span>}
                    {line.status === 'declined' && <span className="block text-sm">You declined this</span>}
                    {line.paid && <span className="flex items-center gap-1 text-sm text-brand-dark"><Check className="h-4 w-4" aria-hidden="true" />Paid</span>}
                  </span>
                  <span className={`shrink-0 ${line.status === 'declined' ? 'line-through' : ''}`}>{line.amountGbp === null || line.status === 'draft' ? 'Price to follow' : gbp(line.amountGbp)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-line pt-4 text-ink">
              {job.money.paid > 0 && <div className="flex justify-between"><dt>Paid</dt><dd>{gbp(job.money.paid)}</dd></div>}
              <div className="flex justify-between text-lg font-medium"><dt>{job.status === 'cancelled' ? 'Agreed price' : 'To pay'}</dt><dd>{gbp(job.status === 'cancelled' ? job.money.total : job.money.due)}</dd></div>
            </dl>
            {job.workDone && <div className="mt-5 border-t border-line pt-4"><h3 className="font-medium text-ink">What we did</h3><p className="mt-1 whitespace-pre-line text-body">{job.workDone}</p></div>}
          </Panel>

          {clientSecret && stripePromise && (
            <Panel title="Pay by card"><EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}><EmbeddedCheckout /></EmbeddedCheckoutProvider></Panel>
          )}

          <Panel title="Messages">
            {job.messages.length === 0 && <p className="mb-4 text-body">Ask us anything about your bike.</p>}
            <ul className="space-y-3">
              {job.messages.map((message: any) => (
                <li key={message.id} className={`max-w-[85%] rounded p-3.5 ${message.sender === 'customer' ? 'ml-auto bg-sage' : 'bg-sunken'}`}>
                  <p className="text-sm text-muted">{message.sender === 'customer' ? 'You' : 'The workshop'}, {formatSlotDay(message.at, true)} {formatSlotTime(message.at)}</p>
                  <p className="mt-1 whitespace-pre-line break-words text-ink">{message.body}</p>
                </li>
              ))}
            </ul>
            <form className="mt-4" onSubmit={async (e) => {
              e.preventDefault()
              const form = e.currentTarget
              if (await act({ action: 'message', body: String(new FormData(form).get('body')) }, 'Message sent.')) form.reset()
            }}>
              <label htmlFor="job-message" className="field-label">Your message</label>
              <textarea id="job-message" name="body" className="field" rows={3} maxLength={2000} required />
              <button className="btn btn-secondary mt-3" disabled={busy}>Send message</button>
            </form>
          </Panel>
        </div>

        <aside className="space-y-6">
          {job.money.due > 0 && proposed.length === 0 && !['cancelled', 'rejected', 'pending_payment'].includes(job.status) && !waiting && !clientSecret && (
            <Panel title={`${gbp(job.money.due)} to pay`}>
              <p className="mb-4 text-body">Pay now by card, or when you collect your bike.</p>
              <button className="btn btn-primary w-full" disabled={busy} onClick={async () => {
                const data = await act({ action: 'pay' }, '')
                if (data?.clientSecret) setClientSecret(data.clientSecret)
              }}>Pay by card</button>
            </Panel>
          )}
          <Panel title="Appointment">
            <dl className="space-y-3 text-body">
              <div><dt className="text-sm text-muted">When</dt><dd className="text-ink">{appointment}</dd></div>
              <div><dt className="text-sm text-muted">Where</dt><dd className="text-ink">{job.address ?? 'Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD'}</dd></div>
              <div><dt className="text-sm text-muted">Bike</dt><dd className="text-ink">{job.bike ?? bikeTypeLabel(job.bikeType)}</dd></div>
              {job.notes && <div><dt className="text-sm text-muted">Your notes</dt><dd className="whitespace-pre-line text-ink">{job.notes}</dd></div>}
            </dl>
            <Photos urls={job.photos} label="Your photo" />
            {job.canChange && !moving && !cancelling && (
              <div className="mt-5 flex flex-wrap gap-2">
                <button className="btn btn-secondary" disabled={busy} onClick={async () => {
                  setBusy(true)
                  const data = await fetch(`${url}?slots=1`).then((res) => res.json()).catch(() => null)
                  setBusy(false)
                  setMoving({ slots: data?.slots ?? [], pick: null })
                }}>Change time</button>
                <button className="btn btn-secondary" onClick={() => setCancelling(true)}>Cancel booking</button>
              </div>
            )}
            {cancelling && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="text-ink">Cancel this booking?{job.money.paid > 0 && ` You have paid ${gbp(job.money.paid)}. We will email you about your refund.`}{job.bought.length > 0 && ' The things you bought stay on your order, and you can collect them.'}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn btn-primary" disabled={busy} onClick={async () => { await act({ action: 'cancel' }, 'Your booking is cancelled.'); setCancelling(false) }}>Yes, cancel it</button>
                  <button className="btn btn-secondary" onClick={() => setCancelling(false)}>Keep it</button>
                </div>
              </div>
            )}
          </Panel>
          {moving && (
            <Panel title="Choose a new time">
              {moving.slots.length > 0 ? (
                <>
                  <SlotPicker slots={moving.slots} value={moving.pick} onChange={(pick) => setMoving({ ...moving, pick })} />
                  <button className="btn btn-primary mt-4 w-full" disabled={busy || !moving.pick} onClick={async () => { if (await act({ action: 'move', startsAt: moving.pick }, 'Your booking has been moved.')) setMoving(null) }}>Move my booking</button>
                </>
              ) : (
                <form onSubmit={async (e) => {
                  e.preventDefault()
                  const form = new FormData(e.currentTarget)
                  if (await act({ action: 'ask_date', date: form.get('date'), window: form.get('window') }, 'We have your new date and will email you to confirm.')) setMoving(null)
                }}>
                  <label htmlFor="job-date" className="field-label">New date</label>
                  <input id="job-date" name="date" type="date" min={londonDate()} className="field" required />
                  <label htmlFor="job-window" className="field-label mt-3">Time of day</label>
                  <select id="job-window" name="window" className="field">{PREFERRED_WINDOWS.map((window) => <option key={window}>{window}</option>)}</select>
                  <button className="btn btn-primary mt-4 w-full" disabled={busy}>Ask for this date</button>
                </form>
              )}
              <button className="btn btn-secondary mt-2 w-full" onClick={() => setMoving(null)}>Keep my time</button>
            </Panel>
          )}
          {job.checkIn && (
            <Panel title="When it arrived"><p className="whitespace-pre-line text-body">{job.checkIn.condition ?? 'No notes yet.'}</p><Photos urls={job.checkIn.photos} label="Check-in photo" /></Panel>
          )}
        </aside>
      </div>
    </div>
  )
}
