'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { JobPicker, PackageCard } from './JobPicker'
import { PhotoUpload, type UploadedPhoto } from './PhotoUpload'
import { SlotPicker } from './SlotPicker'
import {
  formatServicePrice, formatSlotDay, formatSlotTime, gbp, isPackage, londonDate, needsMotorSystem, PREFERRED_WINDOWS, quoteWork, SERVICE_BIKE_TYPES,
  type Quote, type ServiceCategory, type ServiceChannel, type WorkshopService,
} from '@/lib/services/shared'

export interface SavedBike { id: string; name: string; bikeType: string }
interface BookingFormProps {
  channel: ServiceChannel
  services: WorkshopService[]
  categories: ServiceCategory[]
  ebikeSystems: string[]
  assessmentMinutes: number
  initialServices?: string[]
  initialPostcode?: string
  customer?: { name: string; email: string; phone: string } | null
  savedBikes?: SavedBike[]
}
interface Booked {
  reference: string; confirmed: boolean; startsAt: string | null; requestedDate: string | null; requestedWindow: string | null; title: string; jobPath: string
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line-strong pt-6">
      <h2 className="mb-5 text-2xl font-medium text-ink"><span className="mr-2 text-muted">{number}.</span>{title}</h2>
      {children}
    </section>
  )
}

export function QuoteLines({ quote }: { quote: Quote }) {
  return (
    <dl className="space-y-3 text-base">
      {quote.lines.map((line) => (
        <div key={line.slug} className="flex justify-between gap-4">
          <dt className="text-ink">{line.name}{line.note && <span className="block text-sm text-brand-dark">{line.note}</span>}</dt>
          <dd className="shrink-0 text-right text-ink">
            {line.priceGbp < line.listPriceGbp && <span className="mr-2 text-muted line-through"><span className="sr-only">Normally </span>{gbp(line.listPriceGbp)}</span>}
            {line.priceGbp === 0 ? (line.note ? '£0' : 'Free') : `${line.priceType === 'from' ? 'From ' : ''}${gbp(line.priceGbp)}`}
          </dd>
        </div>
      ))}
      {quote.fees.map((fee) => (
        <div key={fee.label} className="flex justify-between gap-4"><dt className="text-ink">{fee.label}</dt><dd className="text-ink">{gbp(fee.amountGbp)}</dd></div>
      ))}
      <div className="flex justify-between gap-4 border-t border-line pt-3 text-lg font-medium text-ink">
        <dt>Total{quote.isFrom ? ' from' : ''}</dt><dd>{gbp(quote.totalGbp)}</dd>
      </div>
    </dl>
  )
}

export function BookingForm({
  channel, services, categories, ebikeSystems, assessmentMinutes, initialServices = [], initialPostcode = '', customer, savedBikes = [],
}: BookingFormProps) {
  const known = initialServices.filter((slug) => services.some((service) => service.slug === slug))
  const wanted = services.find((service) => service.slug === known[0])
  const startType = savedBikes[0]?.bikeType ?? (wanted?.bikeTypes.length && wanted.bikeTypes.length < 4 ? wanted.bikeTypes[0] : '')
  const [bikeType, setBikeType] = useState(startType)
  const [bikeId, setBikeId] = useState(savedBikes[0]?.id ?? '')
  const [chosen, setChosen] = useState<string[]>(known)
  const [view, setView] = useState<'packages' | 'jobs'>(wanted && !isPackage(wanted) ? 'jobs' : 'packages')
  const [motor, setMotor] = useState('')
  const [both, setBoth] = useState<string[]>([])
  const [area, setArea] = useState<{ travelSurchargeGbp: number; minimumBookingGbp: number | null; message: string; covered: boolean } | null>(null)
  const [postcode, setPostcode] = useState(initialPostcode)
  const [slots, setSlots] = useState<{ key: string; list: string[]; error?: string } | null>(null)
  const [startsAt, setStartsAt] = useState<string | null>(null)
  const [askDate, setAskDate] = useState(false)
  const [photos, setPhotos] = useState<UploadedPhoto[]>([])
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [booked, setBooked] = useState<Booked | null>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)

  const suitable = useMemo(() => (bikeType ? services.filter((service) => service.bikeTypes.includes(bikeType)) : services), [services, bikeType])
  const packages = suitable.filter(isPackage)
  const pack = services.find((service) => chosen.includes(service.slug) && isPackage(service))
  const picks = useMemo(() => [...chosen, ...chosen.filter((slug) => both.includes(slug))], [chosen, both])
  const quote = useMemo(() => {
    if (picks.length === 0) return null
    const result = quoteWork(services, picks, { channel, assessmentMinutes, area: area?.covered ? area : null })
    return 'error' in result ? null : result
  }, [services, picks, channel, assessmentMinutes, area])
  const motorNeeded = needsMotorSystem(services, chosen)
  const ready = Boolean(quote && bikeType && (channel === 'workshop' || area?.covered) && (!motorNeeded || motor))

  const slotKey = ready ? new URLSearchParams([
    ['channel', channel], ...picks.map((slug) => ['service', slug]), ...(channel === 'mobile' ? [['postcode', postcode]] : []), ...(motor ? [['motor', motor]] : []),
  ]).toString() : ''
  useEffect(() => {
    if (!slotKey) return
    const stop = new AbortController()
    fetch(`/api/services/slots?${slotKey}`, { signal: stop.signal })
      .then(async (res) => ({ res, data: await res.json() }))
      .then(({ res, data }) => setSlots({ key: slotKey, list: data.slots ?? [], error: res.ok ? undefined : data.error }))
      .catch((cause) => { if (cause?.name !== 'AbortError') setSlots({ key: slotKey, list: [], error: 'We could not load free times. You can still ask for a date.' }) })
    return () => stop.abort()
  }, [slotKey])
  const current = slots?.key === slotKey ? slots : null
  // A time chosen for one set of jobs may not fit another
  const time = startsAt && current?.list.includes(startsAt) ? startsAt : null
  const asking = Boolean(current && (askDate || current.list.length === 0))

  useEffect(() => { if (booked) doneRef.current?.focus() }, [booked])

  const toggle = (slug: string) => {
    const service = services.find((item) => item.slug === slug)!
    setChosen((now) => {
      if (now.includes(slug)) return now.filter((item) => item !== slug)
      // One package for each bike, so a new one replaces the old
      return isPackage(service) ? [slug, ...now.filter((item) => !isPackage(services.find((s) => s.slug === item)!))] : [...now, slug]
    })
    setBoth((now) => now.filter((item) => item !== slug))
  }
  const chooseType = (type: string) => {
    setBikeType(type)
    setBikeId('')
    setChosen((now) => now.filter((slug) => services.find((service) => service.slug === slug)?.bikeTypes.includes(type)))
  }
  const checkPostcode = async () => {
    setError(null)
    try {
      const data = await (await fetch(`/api/services/areas/check?postcode=${encodeURIComponent(postcode)}`)).json()
      setArea({ covered: Boolean(data.covered), message: data.message, travelSurchargeGbp: data.area?.travelSurchargeGbp ?? 0, minimumBookingGbp: data.area?.minimumBookingGbp ?? null })
    } catch {
      setError('We could not check that postcode. Please try again.')
    }
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (name: string) => String(form.get(name) ?? '').trim()
    if (!quote || !bikeType) return setError('Choose your type of bike and a service first.')
    if (!ready) return setError(channel === 'mobile' && !area?.covered ? 'Check your postcode first.' : 'Tell us which motor system your e-bike has.')
    if (!time && !asking) return setError('Choose a time first.')
    setSending(true)
    setError(null)
    try {
      const res = await fetch('/api/services/bookings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel, services: picks, bikeType, bikeId: bikeId || null, bikeName: savedBikes.find((bike) => bike.id === bikeId)?.name ?? (field('bikeName') || null),
          motorSystem: motor || null, notes: field('notes') || null, photoPaths: photos.map((photo) => photo.path),
          startsAt: asking ? null : time, requestedDate: asking ? field('date') : null, requestedWindow: asking ? field('window') : null,
          customerName: field('name'), customerEmail: field('email'), customerPhone: field('phone'), reminderConsent: form.get('reminder') === 'on',
          servicePostcode: channel === 'mobile' ? postcode : null, serviceAddressLine1: field('address') || null, serviceCity: field('town') || null,
          parkingAccessNotes: field('access') || null, website_hp: field('website_hp'),
        }),
      })
      const data = await res.json()
      if (res.ok && data.booking) return setBooked(data.booking)
      setError(data.error ?? 'We could not save your booking. Please try again.')
      if (data.code === 'SLOT_TAKEN') {
        setSlots((now) => now && { ...now, list: now.list.filter((slot) => slot !== time) })
        setStartsAt(null)
      }
    } catch {
      setError('We could not send your booking. Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  if (booked) {
    return (
      <div className="max-w-2xl rounded border border-line bg-surface p-6 sm:p-9">
        <CheckCircle2 className="h-9 w-9 text-brand" aria-hidden="true" />
        <h2 ref={doneRef} tabIndex={-1} className="mt-4 text-3xl font-medium text-ink outline-none">{booked.confirmed ? 'You are booked in' : 'We have your request'}</h2>
        <p className="mt-3 text-lg text-body">
          {booked.confirmed && booked.startsAt
            ? `${booked.title}, ${formatSlotDay(booked.startsAt)} at ${formatSlotTime(booked.startsAt)}.`
            : `${booked.title}. We will email you to confirm a time. Your appointment is not confirmed yet.`}
        </p>
        <p className="mt-3 text-body">Your reference is <strong className="font-medium text-ink">{booked.reference}</strong>. We have emailed you the details.</p>
        <Link href={booked.jobPath} className="btn btn-primary mt-6">View your booking</Link>
      </div>
    )
  }

  const addOns = pack ? suitable.filter((service) => service.packagePrices[pack.slug] > 0 && (channel === 'workshop' || service.mobile)) : []
  const doubles = pack ? [] : services.filter((service) => chosen.includes(service.slug) && service.pairSlug && services.some((other) => other.slug === service.pairSlug))
  const when = time ? `${formatSlotDay(time)} at ${formatSlotTime(time)}` : null

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
      <div className="space-y-10">
        <Step number={1} title="Your bike">
          {savedBikes.length > 0 && (
            <div className="mb-5">
              <label htmlFor="bk-saved" className="field-label">Saved bike</label>
              <select id="bk-saved" className="field" value={bikeId} onChange={(e) => {
                const bike = savedBikes.find((item) => item.id === e.target.value)
                if (bike) chooseType(bike.bikeType)
                setBikeId(bike?.id ?? '')
              }}>
                {savedBikes.map((bike) => <option key={bike.id} value={bike.id}>{bike.name}</option>)}
                <option value="">A different bike</option>
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Type of bike">
            {SERVICE_BIKE_TYPES.map((type) => (
              <button key={type.value} type="button" aria-pressed={bikeType === type.value} onClick={() => chooseType(type.value)}
                className={`min-h-[52px] rounded border px-3 text-base ${bikeType === type.value ? 'border-brand bg-brand font-medium text-white' : 'border-line-strong bg-surface text-ink hover:border-ink'}`}>
                {type.label}
              </button>
            ))}
          </div>
        </Step>

        <Step number={2} title="What it needs">
          <div className="mb-6 grid grid-cols-2 gap-2" role="group" aria-label="Kind of service">
            {([['packages', 'Full service'], ['jobs', 'Fix one thing']] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}
                className={`min-h-[52px] rounded border px-3 text-base font-medium ${view === key ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
          {view === 'packages' ? (
            <div className="grid gap-4 md:grid-cols-2">
              {packages.map((service) => (
                <PackageCard key={service.slug} service={service} selected={chosen.includes(service.slug)} action={
                  <button type="button" aria-pressed={chosen.includes(service.slug)} onClick={() => toggle(service.slug)}
                    aria-label={`${chosen.includes(service.slug) ? 'Chosen' : 'Choose'} ${service.name}`}
                    className={`btn w-full ${chosen.includes(service.slug) ? 'btn-primary' : 'btn-secondary'}`}>
                    {chosen.includes(service.slug) ? 'Chosen' : 'Choose'}
                  </button>
                } />
              ))}
            </div>
          ) : (
            <JobPicker services={suitable} categories={categories} selected={chosen} onToggle={toggle} />
          )}

          {(addOns.length > 0 || doubles.length > 0) && (
            <fieldset className="mt-6 rounded border border-line bg-surface p-5">
              <legend className="px-1 text-base font-medium text-ink">Save when you add</legend>
              {addOns.map((service) => (
                <label key={service.slug} className="flex min-h-[44px] items-center gap-3 text-ink">
                  <input type="checkbox" className="h-5 w-5 accent-brand" checked={chosen.includes(service.slug)} onChange={() => toggle(service.slug)} />
                  {service.name} for {gbp(service.packagePrices[pack!.slug])}, normally {gbp(service.priceGbp)}
                </label>
              ))}
              {doubles.map((service) => {
                const pair = services.find((other) => other.slug === service.pairSlug)!
                return (
                  <label key={service.slug} className="flex min-h-[44px] items-center gap-3 text-ink">
                    <input type="checkbox" className="h-5 w-5 accent-brand" checked={both.includes(service.slug)}
                      onChange={() => setBoth((now) => (now.includes(service.slug) ? now.filter((slug) => slug !== service.slug) : [...now, service.slug]))} />
                    Do both: {pair.name} for {formatServicePrice(pair)}
                  </label>
                )
              })}
            </fieldset>
          )}
          {motorNeeded && (
            <div className="mt-6">
              <label htmlFor="bk-motor" className="field-label">Motor system</label>
              {ebikeSystems.length > 0 ? (
                <select id="bk-motor" className="field" value={motor} onChange={(e) => setMotor(e.target.value)}>
                  <option value="">Choose one</option>
                  {ebikeSystems.map((name) => <option key={name}>{name}</option>)}
                  <option value="Other or not sure">Other or not sure</option>
                </select>
              ) : (
                <input id="bk-motor" className="field" value={motor} onChange={(e) => setMotor(e.target.value)} maxLength={80} />
              )}
              <p className="mt-2 text-sm text-body">It is usually printed on the motor. We do mechanical work only, and check we can work on your system before we confirm.</p>
            </div>
          )}
        </Step>

        {channel === 'mobile' && (
          <Step number={3} title="Where to visit">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bk-postcode" className="field-label">Postcode</label>
                <div className="flex gap-2">
                  <input id="bk-postcode" className="field uppercase" value={postcode} autoComplete="postal-code" onChange={(e) => { setPostcode(e.target.value); setArea(null) }} />
                  <button type="button" className="btn btn-secondary shrink-0" onClick={checkPostcode} disabled={!postcode.trim()}>Check</button>
                </div>
              </div>
              <div><label htmlFor="bk-address" className="field-label">Address</label><input id="bk-address" name="address" className="field" autoComplete="address-line1" required /></div>
              <div><label htmlFor="bk-town" className="field-label">Town</label><input id="bk-town" name="town" className="field" autoComplete="address-level2" required /></div>
              <div><label htmlFor="bk-access" className="field-label">Parking and access <span className="font-normal text-muted">(optional)</span></label><input id="bk-access" name="access" className="field" maxLength={1000} /></div>
            </div>
            {area && <p className={`mt-3 ${area.covered ? 'text-brand-dark' : 'text-red-700'}`} role="status">{area.message}</p>}
          </Step>
        )}

        <Step number={channel === 'mobile' ? 4 : 3} title="When">
          {!ready ? <p className="text-body">Choose your bike and what it needs, and we will show you the free times.</p>
            : !current ? <p className="text-body" role="status">Loading free times…</p>
            : (
              <div className="space-y-5">
                {current.error && <p className="text-red-700" role="alert">{current.error}</p>}
                {current.list.length > 0 && !askDate && (
                  <>
                    {quote?.needsAssessment && <p className="text-body">This is a time to bring your bike in. We assess it, then send you a price to approve before we do the work.</p>}
                    <SlotPicker slots={current.list} value={time} onChange={(slot) => { setStartsAt(slot); setError(null) }} />
                  </>
                )}
                {asking && (
                  <div>
                    <p className="mb-4 text-body">{current.list.length === 0 ? 'We cannot show live times for this yet. Choose a date and we will email you to confirm.' : 'Choose a date and we will email you to confirm.'}</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div><label htmlFor="bk-date" className="field-label">Preferred date</label><input id="bk-date" name="date" type="date" min={londonDate()} className="field" required /></div>
                      <div><label htmlFor="bk-window" className="field-label">Time of day</label><select id="bk-window" name="window" className="field">{PREFERRED_WINDOWS.map((window) => <option key={window}>{window}</option>)}</select></div>
                    </div>
                  </div>
                )}
                {current.list.length > 0 && (
                  <button type="button" className="min-h-[44px] text-sm font-medium text-ink underline underline-offset-4" onClick={() => setAskDate(!askDate)}>
                    {askDate ? 'Show free times' : 'None of these times work for me'}
                  </button>
                )}
              </div>
            )}
        </Step>

        <Step number={channel === 'mobile' ? 5 : 4} title="Your details">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label htmlFor="bk-name" className="field-label">Name</label><input id="bk-name" name="name" className="field" autoComplete="name" defaultValue={customer?.name} required minLength={2} /></div>
            <div><label htmlFor="bk-email" className="field-label">Email</label><input id="bk-email" name="email" type="email" className="field" autoComplete="email" defaultValue={customer?.email} required /></div>
            <div><label htmlFor="bk-phone" className="field-label">Phone</label><input id="bk-phone" name="phone" type="tel" className="field" autoComplete="tel" defaultValue={customer?.phone} required minLength={7} /></div>
            {!bikeId && <div className="sm:col-span-2"><label htmlFor="bk-bike" className="field-label">Bike make and model <span className="font-normal text-muted">(optional)</span></label><input id="bk-bike" name="bikeName" className="field" maxLength={160} /></div>}
            <div className="sm:col-span-2"><label htmlFor="bk-notes" className="field-label">Anything we should know? <span className="font-normal text-muted">(optional)</span></label><textarea id="bk-notes" name="notes" rows={3} className="field" maxLength={3000} /></div>
            <div className="sm:col-span-2"><p className="field-label">Photos of the problem <span className="font-normal text-muted">(optional)</span></p><PhotoUpload photos={photos} onChange={setPhotos} /></div>
            <label className="flex min-h-[44px] items-start gap-3 text-ink sm:col-span-2">
              <input type="checkbox" name="reminder" className="mt-0.5 h-5 w-5 shrink-0 accent-brand" />Email me once when my next service is due
            </label>
            <div className="hidden" aria-hidden="true"><input name="website_hp" tabIndex={-1} autoComplete="off" /></div>
          </div>
        </Step>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start" aria-label="Your booking">
        <div className="rounded border border-line bg-surface p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-medium text-ink">Your booking</h2>
          {quote ? <QuoteLines quote={quote} /> : <p className="text-body">Choose a service to see the price.</p>}
          {quote && <p className="mt-3 text-sm text-body">Labour only. Parts are extra, and we ask before we fit anything you have not booked.</p>}
          {when && !asking && <p className="mt-4 border-t border-line pt-4 text-ink">{when}</p>}
          {error && <p className="mt-4 text-red-700" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary mt-5 min-h-[52px] w-full text-base" disabled={sending || !quote}>
            {sending ? 'Sending…' : asking ? 'Ask for this date' : 'Book now'}
          </button>
          <p className="mt-3 text-sm text-muted">Nothing to pay now.</p>
        </div>
      </aside>
    </form>
  )
}
