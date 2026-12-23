'use client'

import React, { useState } from 'react'
import { SHIPPING_CLASSES } from '@/config/delivery'
import { gbp } from '@/lib/services/shared'
import { Notice } from './workshop/Notice'
import { useWorkshopAction } from './workshop/useWorkshopAction'

const card = 'rounded border border-line bg-white p-5'
const sizeName = (value: string) => SHIPPING_CLASSES.find((item) => item.value === value)?.label ?? value
const numberOrNull = (value: FormDataEntryValue | null) => (value === null || String(value).trim() === '' ? null : Number(value))

export function DeliveryEditor({ zones, rates, settings, usedClasses }: { zones: any[]; rates: any[]; settings: any; usedClasses: string[] }) {
  const { run, busy, notice } = useWorkshopAction('/api/admin/delivery')
  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      {zones.map((zone) => {
        const own = rates.filter((rate) => rate.zone_id === zone.id)
        const missing = usedClasses.filter((value) => !own.some((rate) => rate.shipping_classes.includes(value)))
        const mainland = zone.postcode_prefixes.length === 0
        return (
          <section key={zone.id} className={card}>
            <h2 className="text-lg font-medium text-ink">{mainland ? 'UK mainland (everywhere not listed below)' : zone.name.replace(/^the /, '')}</h2>
            {missing.length > 0 && <p className="mt-1 text-red-700">No price for: {missing.map(sizeName).join(', ')}. These cannot be ordered for delivery here.</p>}
            {!mainland && (
              <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => {
                e.preventDefault()
                void run({ action: 'zone', id: zone.id, prefixes: String(new FormData(e.currentTarget).get('prefixes')).split(/[\s,]+/).filter(Boolean) }, 'Postcodes saved.')
              }}>
                <div className="min-w-[240px] grow">
                  <label htmlFor={`z-${zone.id}`} className="field-label">Postcode areas, such as BT, KA27 or PA20-49</label>
                  <input id={`z-${zone.id}`} name="prefixes" className="field" defaultValue={zone.postcode_prefixes.join(', ')} />
                </div>
                <button className="btn btn-secondary" disabled={busy}>Save postcodes</button>
              </form>
            )}
            <ul className="mt-4 divide-y divide-line border-t border-line">
              {own.map((rate) => (
                <li key={rate.id} className="py-3">
                  <details>
                    <summary className="cursor-pointer text-ink">{rate.name}: {gbp(Number(rate.base_rate_gbp))}{rate.per_item ? ' each' : ''}{rate.free_threshold_gbp !== null && `, free from ${gbp(Number(rate.free_threshold_gbp))}`} <span className="text-body">({rate.shipping_classes.map(sizeName).join(', ')})</span></summary>
                    <RateForm zoneId={zone.id} rate={rate} busy={busy} run={run} />
                  </details>
                </li>
              ))}
              <li className="py-3"><details><summary className="cursor-pointer font-medium text-brand">Add a price</summary><RateForm zoneId={zone.id} rate={null} busy={busy} run={run} /></details></li>
            </ul>
          </section>
        )
      })}

      <form className={card} onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        void run({ action: 'settings', collection_enabled: form.get('collection') === 'on', supplier_buffer_days: Number(form.get('buffer')), bike_handover_minutes: Number(form.get('handover')) }, 'Settings saved.')
      }}>
        <h2 className="mb-4 text-lg font-medium text-ink">Collection and fitting</h2>
        <label className="flex min-h-[44px] items-center gap-3 text-ink"><input type="checkbox" name="collection" defaultChecked={settings.collection_enabled} className="h-5 w-5 accent-brand" /> Customers can collect from the workshop</label>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="d-buffer" className="field-label">Extra days to allow after a supplier part is due, before we fit it</label><input id="d-buffer" name="buffer" type="number" min={0} max={30} required defaultValue={settings.supplier_buffer_days} className="field" /></div>
          <div><label htmlFor="d-handover" className="field-label">Minutes to set up a new bike with its owner (0 for no appointment)</label><input id="d-handover" name="handover" type="number" min={0} max={240} required defaultValue={settings.bike_handover_minutes} className="field" /></div>
        </div>
        <button className="btn btn-primary mt-4" disabled={busy}>Save</button>
      </form>
    </div>
  )
}

function RateForm({ zoneId, rate, busy, run }: { zoneId: string; rate: any | null; busy: boolean; run: (body: object, done?: string) => Promise<boolean> }) {
  const [classes, setClasses] = useState<string[]>(rate?.shipping_classes ?? [])
  const id = rate?.id ?? `new-${zoneId}`
  return (
    <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault()
      const target = e.currentTarget
      const form = new FormData(target)
      const saved = await run({
        action: 'rate', id: rate?.id ?? null, zoneId, name: form.get('name'), priceGbp: Number(form.get('price')), freeFromGbp: numberOrNull(form.get('free')),
        classes, perItem: form.get('each') === 'on', daysMin: numberOrNull(form.get('min')), daysMax: numberOrNull(form.get('max')),
      }, 'Delivery price saved.')
      if (saved && !rate) { target.reset(); setClasses([]) }
    }}>
      <fieldset className="sm:col-span-2">
        <legend className="field-label">Sizes this price covers</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {SHIPPING_CLASSES.map((item) => (
            <label key={item.value} className="flex min-h-[44px] items-center gap-2 text-ink">
              <input type="checkbox" checked={classes.includes(item.value)} onChange={(e) => setClasses(e.target.checked ? [...classes, item.value] : classes.filter((value) => value !== item.value))} className="h-5 w-5 accent-brand" /> {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-2"><label htmlFor={`n-${id}`} className="field-label">Name customers see</label><input id={`n-${id}`} name="name" required minLength={2} maxLength={80} defaultValue={rate?.name ?? ''} className="field" /></div>
      <div><label htmlFor={`p-${id}`} className="field-label">Price (£)</label><input id={`p-${id}`} name="price" type="number" min={0} step="0.01" required defaultValue={rate ? Number(rate.base_rate_gbp) : ''} className="field" /></div>
      <div><label htmlFor={`f-${id}`} className="field-label">Free from (£). Leave empty for never</label><input id={`f-${id}`} name="free" type="number" min={0} step="0.01" defaultValue={rate?.free_threshold_gbp ?? ''} className="field" /></div>
      <div><label htmlFor={`a-${id}`} className="field-label">Shortest delivery time in days</label><input id={`a-${id}`} name="min" type="number" min={0} max={60} defaultValue={rate?.delivery_days_min ?? ''} className="field" /></div>
      <div><label htmlFor={`b-${id}`} className="field-label">Longest. Leave both empty to show no estimate</label><input id={`b-${id}`} name="max" type="number" min={0} max={60} defaultValue={rate?.delivery_days_max ?? ''} className="field" /></div>
      <label className="flex min-h-[44px] items-center gap-3 text-ink sm:col-span-2"><input type="checkbox" name="each" defaultChecked={rate?.per_item ?? false} className="h-5 w-5 accent-brand" /> Charge this for each item</label>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button className="btn btn-primary" disabled={busy || classes.length === 0}>Save price</button>
        {rate && <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => run({ action: 'remove_rate', id: rate.id }, 'Price removed.')}>Remove</button>}
      </div>
    </form>
  )
}
