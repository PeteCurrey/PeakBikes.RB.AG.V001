'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Star,
  Trash2,
  Wrench,
} from 'lucide-react'
import { COMPONENT_CATEGORIES } from '@/lib/customer/bikes'

interface BikeSummaryOption {
  id: string
  ownership_reference: string
  manufacturer: string
  model: string
  is_primary: boolean
}

interface BikeDossierClientProps {
  initialBike: any
  allBikes?: BikeSummaryOption[]
  initialHistory: any[]
  initialComponents: any[]
  initialWarranties: any[]
  initialServices: any[]
  initialTasks: any[]
  initialDocuments: any[]
}

type TabKey = 'overview' | 'components' | 'warranty' | 'services' | 'maintenance' | 'documents'

export function BikeDossierClient({
  initialBike,
  allBikes = [],
  initialHistory,
  initialComponents,
  initialWarranties,
  initialServices,
  initialTasks,
  initialDocuments,
}: BikeDossierClientProps) {
  const router = useRouter()
  const [tab, setTab] = useState<TabKey>('overview')
  const [bike, setBike] = useState(initialBike)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [components, setComponents] = useState(initialComponents)
  const [warranties, setWarranties] = useState(initialWarranties)
  const [services, setServices] = useState(initialServices)
  const [tasks, setTasks] = useState(initialTasks)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Component form state
  const [compCategory, setCompCategory] = useState('fork')
  const [compMfg, setCompMfg] = useState('')
  const [compModel, setCompModel] = useState('')
  const [compSerial, setCompSerial] = useState('')
  const [compOrigin, setCompOrigin] = useState<'original' | 'upgrade' | 'replacement'>('upgrade')
  const [replacesId, setReplacesId] = useState('')

  // Warranty form state
  const [wProvider, setWProvider] = useState('')
  const [wType, setWType] = useState('Manufacturer Frame Warranty')
  const [wRef, setWRef] = useState('')
  const [wStart, setWStart] = useState('')
  const [wEnd, setWEnd] = useState('')
  const [wCoverage, setWCoverage] = useState('')

  // Service form state
  const [sDate, setSDate] = useState(new Date().toISOString().slice(0, 10))
  const [sType, setSType] = useState('Full Service')
  const [sProvider, setSProvider] = useState('')
  const [sWork, setSWork] = useState('')
  const [sParts, setSParts] = useState('')
  const [sFile, setSFile] = useState<File | null>(null)

  // Maintenance custom task state
  const [mTitle, setMTitle] = useState('')
  const [mCategory, setMCategory] = useState<'general' | 'suspension' | 'drivetrain' | 'brakes' | 'wheels'>('general')
  const [mInterval, setMInterval] = useState('90')

  const handleAddComponent = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setFeedback(null)
    const res = await fetch(`/api/account/bikes/${bike.id}/components`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: compCategory,
        manufacturer: compMfg,
        model: compModel,
        serial_number: compSerial || null,
        origin_type: compOrigin,
        replaces_component_id: replacesId || null,
      }),
    })
    const data = await res.json()
    if (!res.ok || !data.ok) {
      setError(data.error || 'Could not add component.')
      return
    }
    setComponents((prev) => [
      data.component,
      ...prev.map((c) =>
        c.id === replacesId ? { ...c, status: 'replaced', replaced_at: data.component.installed_at } : c
      ),
    ])
    setCompMfg('')
    setCompModel('')
    setCompSerial('')
    setReplacesId('')
    setFeedback('Component recorded in bike register.')
    router.refresh()
  }

  const handleAddWarranty = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setFeedback(null)
    const res = await fetch(`/api/account/bikes/${bike.id}/warranties`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        warranty_provider: wProvider,
        warranty_type: wType,
        warranty_reference: wRef || null,
        start_date: wStart || null,
        end_date: wEnd || null,
        coverage_description: wCoverage || null,
        submit_registration: true,
      }),
    })
    const data = await res.json()
    if (!res.ok || !data.ok) {
      setError(data.error || 'Could not record warranty.')
      return
    }
    setWarranties((prev) => [data.warranty, ...prev])
    setWProvider('')
    setWRef('')
    setWCoverage('')
    setFeedback('Warranty details recorded (pending verification).')
    router.refresh()
  }

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setFeedback(null)
    const payload = {
      service_date: sDate,
      service_type: sType,
      service_provider: sProvider,
      work_performed: sWork,
      parts_replaced: sParts || null,
    }
    let res: Response
    if (sFile) {
      const fd = new FormData()
      fd.append('payload', JSON.stringify(payload))
      fd.append('receiptFile', sFile)
      res = await fetch(`/api/account/bikes/${bike.id}/services`, { method: 'POST', body: fd })
    } else {
      res = await fetch(`/api/account/bikes/${bike.id}/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    }
    const data = await res.json()
    if (!res.ok || !data.ok) {
      setError(data.error || 'Could not log service record.')
      return
    }
    setServices((prev) => [data.serviceRecord, ...prev])
    setSProvider('')
    setSWork('')
    setSParts('')
    setSFile(null)
    setFeedback('Service record added.')
    router.refresh()
  }

  const handleCompleteTask = async (taskId: string) => {
    setError(null)
    const today = new Date().toISOString().slice(0, 10)
    const res = await fetch(`/api/account/bikes/${bike.id}/maintenance`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId, completed_at: today }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? data.task : t)))
      setFeedback('Maintenance task marked completed and next interval scheduled.')
    }
  }

  const handleAddMaintenanceTask = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const res = await fetch(`/api/account/bikes/${bike.id}/maintenance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: mTitle,
        category: mCategory,
        interval_days: Number(mInterval) || 90,
      }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setTasks((prev) => [...prev, data.task])
      setMTitle('')
      setFeedback('Custom maintenance reminder added.')
    }
  }

  const handleSetPrimary = async () => {
    setError(null)
    const res = await fetch(`/api/account/bikes/${bike.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_primary: true }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setBike(data.bike)
      setFeedback('Designated as your primary bike.')
      router.refresh()
    } else {
      setError(data.error || 'Could not update primary bike.')
    }
  }

  const handleRemoveBike = async () => {
    setError(null)
    const res = await fetch(`/api/account/bikes/${bike.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (res.ok && data.ok) {
      router.push('/account/bikes')
      router.refresh()
    } else {
      setError(data.error || 'Could not remove bike.')
      setConfirmRemove(false)
    }
  }

  const activeComponents = components.filter((c) => c.status === 'active')

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-pb-border pb-5">
        <div className="space-y-1">
          <Link
            href="/account/bikes"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-av-mist hover:text-av-ivory"
          >
            <ArrowLeft size={14} />
            <span>Back to My Bikes</span>
          </Link>
          <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent pt-1">
            {bike.ownership_reference} · {bike.manufacturer} {bike.model_year ?? ''}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl text-av-ivory">{bike.model}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {allBikes.length > 1 && (
            <select
              aria-label="Switch bike"
              value={bike.id}
              onChange={(e) => router.push(`/account/bikes/${e.target.value}`)}
              className="px-3 py-1.5 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            >
              {allBikes.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.manufacturer} {b.model} ({b.ownership_reference}){b.is_primary ? ' ★' : ''}
                </option>
              ))}
            </select>
          )}
          {!bike.is_primary ? (
            <button
              type="button"
              onClick={handleSetPrimary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] border border-av-accent/60 text-av-ivory rounded-sm hover:bg-av-accent hover:text-av-ink transition-colors"
            >
              <Star size={12} />
              <span>Set Primary</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] uppercase tracking-[0.14em] bg-av-accent/15 border border-av-accent/40 rounded-sm text-av-accent">
              <Star size={12} />
              <span>Primary Bike</span>
            </span>
          )}
          <span className="px-3 py-1 text-[11px] uppercase tracking-[0.14em] border border-pb-border rounded-sm text-av-ivory">
            Verification: {bike.verification_status.replace('_', ' ')}
          </span>
          <span className="px-3 py-1 text-[11px] uppercase tracking-[0.14em] border border-pb-border rounded-sm text-av-mist">
            Warranty: {bike.warranty_status.replace('_', ' ')}
          </span>
          {!confirmRemove ? (
            <button
              type="button"
              onClick={() => setConfirmRemove(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] uppercase tracking-[0.12em] border border-pb-border text-av-graphite hover:text-red-300 hover:border-red-500/40 rounded-sm transition-colors"
            >
              <Trash2 size={12} />
              <span>Remove</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRemoveBike}
                className="px-2.5 py-1.5 text-[11px] uppercase tracking-[0.12em] bg-red-500/20 border border-red-500/50 text-red-200 rounded-sm"
              >
                Confirm Remove
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="px-2 py-1.5 text-[11px] text-av-mist"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-pb-border pb-3">
        {(
          [
            ['overview', 'Overview'],
            ['components', `Components (${components.length})`],
            ['warranty', `Warranty (${warranties.length})`],
            ['services', `Service History (${services.length})`],
            ['maintenance', `Maintenance (${tasks.length})`],
            ['documents', `Documents (${initialDocuments.length})`],
          ] as Array<[TabKey, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 text-xs uppercase tracking-[0.13em] rounded-sm border transition-colors ${
              tab === key
                ? 'bg-av-panel border-av-accent text-av-ivory'
                : 'border-transparent text-av-mist hover:text-av-ivory'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-3 border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-xs rounded-sm">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-3 border border-red-500/40 bg-red-500/10 text-red-200 text-xs rounded-sm">
          {error}
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-av-panel border border-pb-border rounded-sm overflow-hidden">
            <div className="relative h-56 bg-av-obsidian flex items-center justify-center">
              {bike.image_url ? (
                <Image
                  src={bike.image_url}
                  alt={`${bike.manufacturer} ${bike.model}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 33vw"
                />
              ) : (
                <Bike size={44} className="text-av-graphite" />
              )}
            </div>
            <div className="p-4 space-y-2 text-xs text-av-mist">
              <div>Purchase Source: {bike.purchase_source === 'peak_bikes' ? 'Peak Bikes' : 'External Retailer'}</div>
              <div>Original Retailer: {bike.original_retailer || '—'}</div>
              <div>Purchase Date: {bike.purchase_date || '—'}</div>
              <div>Registered: {new Date(bike.registration_date).toLocaleDateString('en-GB')}</div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-av-panel border border-pb-border rounded-sm p-5 space-y-3">
              <h2 className="text-xs uppercase tracking-[0.16em] text-av-accent">Identity &amp; Specifications</h2>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-av-obsidian/50 border border-pb-border rounded-sm">
                  <span className="text-av-graphite block">Frame Serial Number</span>
                  <span className="text-av-ivory font-medium">{bike.frame_serial_number || 'Not recorded'}</span>
                </div>
                <div className="p-3 bg-av-obsidian/50 border border-pb-border rounded-sm">
                  <span className="text-av-graphite block">Frame Size / Colour</span>
                  <span className="text-av-ivory font-medium">
                    {[bike.frame_size, bike.colour].filter(Boolean).join(' · ') || '—'}
                  </span>
                </div>
                <div className="p-3 bg-av-obsidian/50 border border-pb-border rounded-sm">
                  <span className="text-av-graphite block">Category</span>
                  <span className="text-av-ivory font-medium uppercase">{bike.bike_category}</span>
                </div>
                <div className="p-3 bg-av-obsidian/50 border border-pb-border rounded-sm">
                  <span className="text-av-graphite block">Active Components</span>
                  <span className="text-av-ivory font-medium">{activeComponents.length} recorded</span>
                </div>
              </div>
            </div>

            <div className="bg-av-panel border border-pb-border rounded-sm p-5 space-y-3">
              <h2 className="text-xs uppercase tracking-[0.16em] text-av-accent">Ownership Audit Timeline</h2>
              <div className="space-y-2">
                {initialHistory.map((h) => (
                  <div key={h.id} className="text-xs border-l-2 border-av-accent/60 pl-3 py-1">
                    <div className="text-av-ivory font-medium">{h.event_type.replace('_', ' ')}</div>
                    <div className="text-av-mist">{h.note}</div>
                    <div className="text-[11px] text-av-graphite">
                      {new Date(h.created_at).toLocaleString('en-GB')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'components' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddComponent} className="bg-av-panel border border-pb-border rounded-sm p-5 space-y-3">
            <h2 className="text-xs uppercase tracking-[0.16em] text-av-accent">Add or Replace Component</h2>
            <select
              value={compCategory}
              onChange={(e) => setCompCategory(e.target.value)}
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            >
              {COMPONENT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              required
              value={compMfg}
              onChange={(e) => setCompMfg(e.target.value)}
              placeholder="Manufacturer (e.g. Fox)"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <input
              required
              value={compModel}
              onChange={(e) => setCompModel(e.target.value)}
              placeholder="Model (e.g. 36 Factory Grip2)"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <input
              value={compSerial}
              onChange={(e) => setCompSerial(e.target.value)}
              placeholder="Serial Number (optional)"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <select
              value={compOrigin}
              onChange={(e) => setCompOrigin(e.target.value as any)}
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            >
              <option value="original">Original Equipment</option>
              <option value="upgrade">Upgrade</option>
              <option value="replacement">Replacement</option>
            </select>
            {activeComponents.length > 0 && (
              <select
                value={replacesId}
                onChange={(e) => setReplacesId(e.target.value)}
                className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
              >
                <option value="">Not replacing an existing component</option>
                {activeComponents.map((c) => (
                  <option key={c.id} value={c.id}>
                    Replaces: {c.category} — {c.manufacturer} {c.model}
                  </option>
                ))}
              </select>
            )}
            <button
              type="submit"
              className="w-full py-2.5 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
            >
              Save Component
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {components.length === 0 ? (
              <div className="bg-av-panel border border-pb-border rounded-sm p-6 text-xs text-av-mist">
                No components recorded yet. Add forks, shocks, brakes, drivetrain, or wheels to track upgrades and serial numbers.
              </div>
            ) : (
              components.map((c) => (
                <div
                  key={c.id}
                  className="bg-av-panel border border-pb-border rounded-sm p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.14em] text-av-accent">
                      {c.category.replace('_', ' ')} · {c.origin_type}
                    </div>
                    <div className="text-sm text-av-ivory font-medium">
                      {c.manufacturer} {c.model}
                    </div>
                    <div className="text-xs text-av-mist">
                      Serial: {c.serial_number || '—'} · Installed: {c.installed_at || '—'}
                      {c.replaced_at ? ` · Replaced: ${c.replaced_at}` : ''}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] border rounded-sm ${
                      c.status === 'active'
                        ? 'border-emerald-500/40 text-emerald-300'
                        : 'border-pb-border text-av-graphite'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'warranty' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddWarranty} className="bg-av-panel border border-pb-border rounded-sm p-5 space-y-3">
            <h2 className="text-xs uppercase tracking-[0.16em] text-av-accent">Record Warranty</h2>
            <input
              required
              value={wProvider}
              onChange={(e) => setWProvider(e.target.value)}
              placeholder="Warranty Provider (e.g. Santa Cruz)"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <input
              required
              value={wType}
              onChange={(e) => setWType(e.target.value)}
              placeholder="Warranty Type"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <input
              value={wRef}
              onChange={(e) => setWRef(e.target.value)}
              placeholder="Warranty Reference (optional)"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={wStart}
                onChange={(e) => setWStart(e.target.value)}
                className="px-2 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
              />
              <input
                type="date"
                value={wEnd}
                onChange={(e) => setWEnd(e.target.value)}
                className="px-2 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
              />
            </div>
            <textarea
              rows={2}
              value={wCoverage}
              onChange={(e) => setWCoverage(e.target.value)}
              placeholder="Coverage notes"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
            >
              Submit Warranty Record
            </button>
            <p className="text-[11px] text-av-graphite">
              Need to raise a warranty claim? Open a Warranty ticket in the{' '}
              <Link href="/account/support" className="text-av-accent underline">
                Support Centre
              </Link>
              .
            </p>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {warranties.length === 0 ? (
              <div className="bg-av-panel border border-pb-border rounded-sm p-6 text-xs text-av-mist">
                No warranty records added yet. Customer-submitted records are clearly labelled until verified.
              </div>
            ) : (
              warranties.map((w) => (
                <div key={w.id} className="bg-av-panel border border-pb-border rounded-sm p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm text-av-ivory font-medium inline-flex items-center gap-2">
                      <ShieldCheck size={15} className="text-av-accent" />
                      <span>
                        {w.warranty_provider} — {w.warranty_type}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] border border-pb-border rounded-sm text-av-mist">
                      {w.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-av-mist">
                    Ref: {w.warranty_reference || '—'} · Start: {w.start_date || '—'} · End: {w.end_date || '—'}
                  </div>
                  {w.coverage_description && (
                    <p className="text-xs text-av-graphite">{w.coverage_description}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'services' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddService} className="bg-av-panel border border-pb-border rounded-sm p-5 space-y-3">
            <h2 className="text-xs uppercase tracking-[0.16em] text-av-accent">Log Service Record</h2>
            <input
              type="date"
              required
              value={sDate}
              onChange={(e) => setSDate(e.target.value)}
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <input
              required
              value={sType}
              onChange={(e) => setSType(e.target.value)}
              placeholder="Service Type"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <input
              required
              value={sProvider}
              onChange={(e) => setSProvider(e.target.value)}
              placeholder="Service Provider / Workshop"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <textarea
              required
              rows={2}
              value={sWork}
              onChange={(e) => setSWork(e.target.value)}
              placeholder="Work performed"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <input
              value={sParts}
              onChange={(e) => setSParts(e.target.value)}
              placeholder="Parts replaced (optional)"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              onChange={(e) => setSFile(e.target.files?.[0] ?? null)}
              className="text-xs text-av-mist"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
            >
              Save Service Record
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {services.length === 0 ? (
              <div className="bg-av-panel border border-pb-border rounded-sm p-6 text-xs text-av-mist">
                No service records logged yet. Keep a permanent workshop &amp; home service history with receipts.
              </div>
            ) : (
              services.map((s) => (
                <div key={s.id} className="bg-av-panel border border-pb-border rounded-sm p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm text-av-ivory font-medium inline-flex items-center gap-2">
                      <Wrench size={14} className="text-av-accent" />
                      <span>
                        {s.service_type} — {s.service_provider}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] border border-pb-border rounded-sm text-av-mist">
                      {s.verification_status.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-av-mist">
                    {s.service_reference} · {s.service_date}
                  </div>
                  <p className="text-xs text-av-ivory/90">{s.work_performed}</p>
                  {s.parts_replaced && (
                    <p className="text-xs text-av-graphite">Parts: {s.parts_replaced}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'maintenance' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddMaintenanceTask} className="bg-av-panel border border-pb-border rounded-sm p-5 space-y-3">
            <h2 className="text-xs uppercase tracking-[0.16em] text-av-accent">Add Maintenance Reminder</h2>
            <input
              required
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              placeholder="Task (e.g. Rear Shock Air Can Service)"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <select
              value={mCategory}
              onChange={(e) => setMCategory(e.target.value as any)}
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            >
              <option value="general">General Bike</option>
              <option value="suspension">Suspension</option>
              <option value="drivetrain">Drivetrain</option>
              <option value="brakes">Brakes</option>
              <option value="wheels">Wheels</option>
            </select>
            <input
              type="number"
              min={1}
              max={1825}
              value={mInterval}
              onChange={(e) => setMInterval(e.target.value)}
              placeholder="Interval (days)"
              className="w-full px-3 py-2 bg-av-obsidian border border-pb-border rounded-sm text-xs text-av-ivory"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-av-accent text-av-ink text-xs font-semibold uppercase tracking-[0.14em] rounded-sm"
            >
              Add Task
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {tasks.map((t) => (
              <div
                key={t.id}
                className="bg-av-panel border border-pb-border rounded-sm p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] uppercase tracking-[0.12em] text-av-accent">
                    {t.category} · {t.guidance_source === 'manufacturer_guidance' ? 'Manufacturer Guidance' : 'General Recommendation'}
                  </div>
                  <div className="text-sm text-av-ivory font-medium">{t.title}</div>
                  <div className="text-xs text-av-mist">
                    Due: {t.next_due_at || '—'} · Last completed: {t.last_completed_at || 'Never'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] border border-pb-border rounded-sm text-av-mist">
                    {t.status.replace('_', ' ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCompleteTask(t.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-av-accent/60 text-av-ivory text-xs rounded-sm hover:bg-av-accent hover:text-av-ink transition-colors"
                  >
                    <CheckCircle2 size={13} />
                    <span>Mark Done</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="space-y-3">
          {initialDocuments.length === 0 ? (
            <div className="bg-av-panel border border-pb-border rounded-sm p-6 text-xs text-av-mist">
              No bike-linked documents uploaded yet. Proof of purchase and service receipts uploaded here or during registration appear in your private Documents Centre.
            </div>
          ) : (
            initialDocuments.map((doc) => (
              <div
                key={doc.id}
                className="bg-av-panel border border-pb-border rounded-sm p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <FileText size={16} className="text-av-accent" />
                  <div>
                    <div className="text-sm text-av-ivory">{doc.title || doc.file_name}</div>
                    <div className="text-xs text-av-mist">
                      {doc.doc_type.replaceAll('_', ' ')} · {new Date(doc.created_at).toLocaleDateString('en-GB')}
                    </div>
                  </div>
                </div>
                <a
                  href={`/api/account/documents/${doc.id}`}
                  className="px-3 py-1.5 border border-pb-border text-xs text-av-ivory rounded-sm hover:border-av-accent"
                >
                  Download
                </a>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
