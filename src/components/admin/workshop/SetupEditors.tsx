'use client'

import React, { useState } from 'react'
import { gbp } from '@/lib/services/shared'
import { Notice } from './Notice'
import { useWorkshopAction } from './useWorkshopAction'

const DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']] as const
const clock = (value?: string) => value?.slice(0, 5) ?? ''
const lines = (value: FormDataEntryValue | null) => String(value ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
const number = (form: FormData, name: string) => Number(form.get(name) || 0)
const card = 'rounded border border-line bg-white p-5'

function Field({ label, name, id, ...props }: { label: string; name: string; id: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <div><label htmlFor={id} className="field-label">{label}</label><input id={id} name={name} className="field" {...props} /></div>
}

const MODES = [
  ['instant', 'Book a time at once'], ['assessment_first', 'Assess first, then approve a price'], ['staff_only', 'Staff only'],
  ['hidden_duplicate', 'Hidden: same as another job'], ['hidden_until_capability_confirmed', 'Hidden: not offered yet'],
] as const

export function PricesEditor({ services, categories }: { services: any[]; categories: { id: string; name: string }[] }) {
  const { run, busy, notice } = useWorkshopAction()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const found = services.filter((service) => service.name.toLowerCase().includes(query.toLowerCase()))
  return (
    <div className="space-y-5">
      <Notice notice={notice} />
      <div className="max-w-md"><label htmlFor="price-q" className="field-label">Find a job</label><input id="price-q" type="search" className="field" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      {categories.map((category) => {
        const rows = found.filter((service) => service.category_id === category.id)
        if (rows.length === 0) return null
        return (
          <section key={category.id}>
            <h2 className="mb-2 text-lg font-medium text-ink">{category.name}</h2>
            <ul className="divide-y divide-line rounded border border-line bg-white">
              {rows.map((service) => (
                <li key={service.id} className="p-4">
                  <button type="button" className="flex min-h-[44px] w-full items-center justify-between gap-4 text-left" aria-expanded={open === service.id} onClick={() => setOpen(open === service.id ? null : service.id)}>
                    <span className="text-ink">{service.name}<span className="block text-sm text-muted">{MODES.find(([key]) => key === service.booking_mode)?.[1]}{service.max_minutes && `, up to ${service.max_minutes} minutes`}</span></span>
                    <span className="font-medium text-ink">{service.price_type === 'free' ? 'Free' : `${service.price_type === 'from' ? 'From ' : ''}${gbp(Number(service.workshop_price_gbp))}${service.price_type === 'hourly' ? ' an hour' : ''}`}</span>
                  </button>
                  {open === service.id && (
                    <form className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2" onSubmit={async (e) => {
                      e.preventDefault()
                      const form = new FormData(e.currentTarget)
                      await run({
                        action: 'service', id: service.id, name: form.get('name'), summary: form.get('summary'), price: number(form, 'price'), priceType: form.get('priceType'),
                        minMinutes: number(form, 'min') || null, maxMinutes: number(form, 'max') || null, bookingMode: form.get('mode'), included: lines(form.get('included')),
                        extra: lines(form.get('extra')), symptoms: form.get('symptoms'), mobile: form.get('mobile') === 'on',
                      }, `${form.get('name')} is saved. The website shows it now.`)
                    }}>
                      <Field id={`n-${service.id}`} label="Name" name="name" defaultValue={service.name} required />
                      <Field id={`s-${service.id}`} label="Short description" name="summary" defaultValue={service.short_description ?? ''} />
                      <Field id={`p-${service.id}`} label="Price the customer pays (£)" name="price" type="number" min={0} step="0.01" defaultValue={Number(service.workshop_price_gbp)} required />
                      <div><label htmlFor={`t-${service.id}`} className="field-label">Kind of price</label><select id={`t-${service.id}`} name="priceType" defaultValue={service.price_type} className="field"><option value="fixed">Fixed</option><option value="from">From</option><option value="free">Free</option><option value="hourly">Hourly</option></select></div>
                      <Field id={`a-${service.id}`} label="Shortest time (minutes)" name="min" type="number" min={0} defaultValue={service.min_minutes ?? ''} />
                      <Field id={`b-${service.id}`} label="Longest time (minutes)" name="max" type="number" min={0} defaultValue={service.max_minutes ?? ''} />
                      <div><label htmlFor={`m-${service.id}`} className="field-label">How it is booked</label><select id={`m-${service.id}`} name="mode" defaultValue={service.booking_mode} className="field">{MODES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
                      <Field id={`y-${service.id}`} label="Symptoms, separated by commas" name="symptoms" defaultValue={Array.isArray(service.symptoms_or_reasons) ? service.symptoms_or_reasons.join(', ') : service.symptoms_or_reasons ?? ''} />
                      <div><label htmlFor={`i-${service.id}`} className="field-label">Included, one on each line</label><textarea id={`i-${service.id}`} name="included" rows={5} className="field" defaultValue={(service.inclusions_json ?? []).join('\n')} /></div>
                      <div><label htmlFor={`e-${service.id}`} className="field-label">Extra, one on each line</label><textarea id={`e-${service.id}`} name="extra" rows={5} className="field" defaultValue={(service.exclusions_json ?? []).join('\n')} /></div>
                      <label className="flex min-h-[44px] items-center gap-3 text-ink"><input type="checkbox" name="mobile" defaultChecked={service.operation_mode !== 'workshop_only'} className="h-5 w-5 accent-brand" />Can be done on a mobile visit</label>
                      <div className="sm:col-span-2"><button className="btn btn-primary" disabled={busy}>Save {service.name}</button></div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

export function HoursEditor({ settings, hours, mechanics, shifts, closures, systems }: { settings: any; hours: any[]; mechanics: any[]; shifts: any[]; closures: any[]; systems: string[] }) {
  const { run, busy, notice } = useWorkshopAction()
  const ready = hours.length > 0 && shifts.some((shift) => mechanics.find((mechanic) => mechanic.id === shift.mechanic_id)?.is_active)
  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      {!ready && <p className="rounded border border-line-strong bg-white p-4 text-ink">Customers cannot see free times yet. Add opening hours, then a mechanic and their working days. Until then, bookings arrive as requests.</p>}
      <form className={card} onSubmit={async (e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        await run({ action: 'hours', hours: DAYS.filter(([day]) => form.get(`o${day}`) && form.get(`c${day}`)).map(([day]) => ({ weekday: day, opens: form.get(`o${day}`), closes: form.get(`c${day}`) })) }, 'Opening hours are saved.')
      }}>
        <h2 className="text-lg font-medium text-ink">Workshop opening hours</h2>
        <p className="mb-4 text-sm text-body">Leave a day blank if you are closed.</p>
        {DAYS.map(([day, name]) => {
          const row = hours.find((item) => item.weekday === day)
          return (
            <div key={day} className="grid grid-cols-[6.5rem_1fr_1fr] items-center gap-3 py-1.5">
              <span className="text-ink">{name}</span>
              <input type="time" name={`o${day}`} aria-label={`${name} opens`} defaultValue={clock(row?.opens)} className="field" />
              <input type="time" name={`c${day}`} aria-label={`${name} closes`} defaultValue={clock(row?.closes)} className="field" />
            </div>
          )
        })}
        <button className="btn btn-primary mt-4" disabled={busy}>Save opening hours</button>
      </form>

      {mechanics.map((mechanic) => (
        <form key={mechanic.id} className={card} onSubmit={async (e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const rows = DAYS.filter(([day]) => form.get(`s${day}`) && form.get(`e${day}`)).map(([day]) => ({ channel: form.get(`k${day}`), weekday: day, starts_at: form.get(`s${day}`), ends_at: form.get(`e${day}`) }))
          if (await run({ action: 'mechanic', id: mechanic.id, name: form.get('name'), active: form.get('active') === 'on' })) await run({ action: 'shifts', mechanicId: mechanic.id, shifts: rows }, `${form.get('name')} is saved.`)
        }}>
          <div className="mb-4 flex flex-wrap items-end gap-4">
            <div className="grow sm:max-w-xs"><Field id={`mn-${mechanic.id}`} label="Mechanic" name="name" defaultValue={mechanic.name} required /></div>
            <label className="flex min-h-[44px] items-center gap-3 text-ink"><input type="checkbox" name="active" defaultChecked={mechanic.is_active} className="h-5 w-5 accent-brand" />Working here</label>
          </div>
          {DAYS.map(([day, name]) => {
            const row = shifts.find((item) => item.mechanic_id === mechanic.id && item.weekday === day)
            return (
              <div key={day} className="grid grid-cols-2 items-center gap-3 py-1.5 sm:grid-cols-[6.5rem_1fr_1fr_1fr]">
                <span className="text-ink">{name}</span>
                <select name={`k${day}`} aria-label={`${name} place`} defaultValue={row?.channel ?? 'workshop'} className="field"><option value="workshop">Workshop</option><option value="mobile">Mobile</option></select>
                <input type="time" name={`s${day}`} aria-label={`${name} starts`} defaultValue={clock(row?.starts_at)} className="field" />
                <input type="time" name={`e${day}`} aria-label={`${name} ends`} defaultValue={clock(row?.ends_at)} className="field" />
              </div>
            )
          })}
          <button className="btn btn-primary mt-4" disabled={busy}>Save {mechanic.name}</button>
        </form>
      ))}
      <form className={`${card} flex flex-wrap items-end gap-3`} onSubmit={async (e) => {
        e.preventDefault()
        const form = e.currentTarget
        if (await run({ action: 'mechanic', id: null, name: new FormData(form).get('name'), active: true }, 'Mechanic added. Now set their working days.')) form.reset()
      }}>
        <div className="grow sm:max-w-xs"><Field id="new-mechanic" label="Add a mechanic" name="name" required minLength={2} /></div><button className="btn btn-secondary" disabled={busy}>Add</button>
      </form>

      <section className={card}>
        <h2 className="mb-3 text-lg font-medium text-ink">Holidays and closures</h2>
        <ul className="mb-4 divide-y divide-line">
          {closures.map((closure) => (
            <li key={closure.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-ink">
              <span>{closure.starts_on} to {closure.ends_on}, {closure.mechanic_id ? mechanics.find((mechanic) => mechanic.id === closure.mechanic_id)?.name : 'everyone'}{closure.reason && `: ${closure.reason}`}</span>
              <button className="btn btn-secondary" disabled={busy} onClick={() => run({ action: 'remove_closure', id: closure.id }, 'Closure removed.')}>Remove</button>
            </li>
          ))}
        </ul>
        <form className="grid items-end gap-3 sm:grid-cols-5" onSubmit={async (e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          await run({ action: 'closure', startsOn: form.get('from'), endsOn: form.get('to'), mechanicId: form.get('who') || null, reason: form.get('reason') }, 'Closure added. Check for jobs already booked on those days.')
        }}>
          <Field id="cl-from" label="First day" name="from" type="date" required /><Field id="cl-to" label="Last day" name="to" type="date" required />
          <div><label htmlFor="cl-who" className="field-label">Who</label><select id="cl-who" name="who" className="field"><option value="">Everyone</option>{mechanics.map((mechanic) => <option key={mechanic.id} value={mechanic.id}>{mechanic.name}</option>)}</select></div>
          <Field id="cl-why" label="Reason" name="reason" /><button className="btn btn-secondary" disabled={busy}>Add</button>
        </form>
      </section>

      <form className={card} onSubmit={async (e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        await run({ action: 'settings', ...Object.fromEntries(RULES.map(([key]) => [key, number(form, key)])) }, 'Booking rules are saved.')
      }}>
        <h2 className="mb-4 text-lg font-medium text-ink">Booking rules</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RULES.map(([key, label]) => key === 'slot_step_minutes'
            ? <div key={key}><label htmlFor={key} className="field-label">{label}</label><select id={key} name={key} defaultValue={settings[key]} className="field"><option>15</option><option>30</option><option>60</option></select></div>
            : <Field key={key} id={key} name={key} label={label} type="number" min={0} defaultValue={settings[key]} required />)}
        </div>
        <button className="btn btn-primary mt-4" disabled={busy}>Save booking rules</button>
      </form>

      <form className={card} onSubmit={async (e) => {
        e.preventDefault()
        await run({ action: 'ebike_systems', names: lines(new FormData(e.currentTarget).get('names')) }, 'E-bike systems are saved.')
      }}>
        <label htmlFor="eb-names" className="field-label">E-bike motor systems you accept, one on each line</label>
        <textarea id="eb-names" name="names" rows={5} className="field" defaultValue={systems.join('\n')} />
        <p className="mt-2 text-sm text-body">Bikes with any other system arrive as requests, so you can check first.</p>
        <button className="btn btn-primary mt-4" disabled={busy}>Save systems</button>
      </form>
    </div>
  )
}
const RULES = [
  ['handover_minutes', 'Handover after each job (minutes)'], ['slot_step_minutes', 'Times start every (minutes)'], ['free_checks_per_day', 'Free health checks a day'],
  ['notice_hours', 'Notice needed (hours)'], ['horizon_days', 'Book ahead (days)'], ['assessment_minutes', 'Assessment length (minutes)'],
  ['travel_minutes', 'Travel between visits (minutes)'], ['service_reminder_months', 'Service reminder after (months)'],
] as const

export function AreasEditor({ areas, enquiries }: { areas: any[]; enquiries: any[] }) {
  const { run, busy, notice } = useWorkshopAction()
  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      {areas.map((area) => (
        <form key={area.id} className={`${card} grid items-end gap-4 sm:grid-cols-[5rem_1fr_1fr_1fr_auto_auto]`} onSubmit={async (e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          await run({ action: 'area', id: area.id, travelSurchargeGbp: number(form, 'fee'), minimumGbp: form.get('min') ? number(form, 'min') : null, travelMinutes: form.get('travel') ? number(form, 'travel') : null, active: form.get('active') === 'on' }, `${area.postcode_prefix} is saved.`)
        }}>
          <h2 className="self-center text-lg font-medium text-ink">{area.postcode_prefix}</h2>
          <Field id={`f-${area.id}`} label="Call-out fee (£)" name="fee" type="number" min={0} step="0.01" defaultValue={Number(area.travel_surcharge_gbp)} />
          <Field id={`g-${area.id}`} label="Least labour (£)" name="min" type="number" min={0} step="0.01" defaultValue={area.minimum_booking_gbp ?? ''} />
          <Field id={`h-${area.id}`} label="Travel (minutes)" name="travel" type="number" min={0} defaultValue={area.travel_minutes ?? ''} />
          <label className="flex min-h-[44px] items-center gap-2 text-ink"><input type="checkbox" name="active" defaultChecked={area.is_active} className="h-5 w-5 accent-brand" />Visited</label>
          <button className="btn btn-secondary" disabled={busy}>Save<span className="sr-only"> {area.postcode_prefix}</span></button>
        </form>
      ))}
      <section>
        <h2 className="mb-2 text-lg font-medium text-ink">People asking for a new area</h2>
        {enquiries.length === 0 ? <p className="text-body">None yet.</p> : (
          <ul className="divide-y divide-line rounded border border-line bg-white">
            {enquiries.map((row) => <li key={row.id} className="p-4 text-ink">{row.postcode}, {row.customer_name ?? 'no name'} <span className="block text-sm text-body">{row.customer_email}{row.notes && `: ${row.notes}`}</span></li>)}
          </ul>
        )}
      </section>
    </div>
  )
}
