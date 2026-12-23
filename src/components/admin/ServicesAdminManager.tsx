'use client'

import React, { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BOOKING_STATUSES, SERVICE_BIKE_TYPES } from '@/lib/services/shared'

interface ServicesAdminManagerProps {
  initialBookings: any[]
  initialPlans: any[]
  initialCatalog: any[]
  initialCategories: any[]
  initialAreas: any[]
  initialSlots: any[]
  initialEnquiries: any[]
}

const PRICING_MODE_OPTIONS = [
  { value: 'quote_only', label: 'Available after quotation' },
  { value: 'subject_to_inspection', label: 'Subject to inspection' },
  { value: 'starting_from', label: 'Starting from (£)' },
  { value: 'fixed', label: 'Fixed price (£)' },
] as const

export function ServicesAdminManager({
  initialBookings,
  initialPlans,
  initialCatalog,
  initialCategories,
  initialAreas,
  initialSlots,
  initialEnquiries,
}: ServicesAdminManagerProps) {
  const router = useRouter()
  const [tab, setTab] = useState<
    'bookings' | 'plans' | 'catalog' | 'categories' | 'areas' | 'slots' | 'enquiries'
  >('bookings')
  const [bookings, setBookings] = useState(initialBookings)
  const [plans, setPlans] = useState(initialPlans)
  const [catalog, setCatalog] = useState(initialCatalog)
  const [categories, setCategories] = useState(initialCategories)
  const [areas, setAreas] = useState(initialAreas)
  const [slots, setSlots] = useState(initialSlots)
  const [enquiries, setEnquiries] = useState(initialEnquiries)
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  // Bookings filter & expanded editor
  const [bookingQuery, setBookingQuery] = useState('')
  const [bookingChannelFilter, setBookingChannelFilter] = useState<'all' | 'workshop' | 'mobile'>('all')
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('all')
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null)

  // Catalog search/filter & editor
  const [catalogQuery, setCatalogQuery] = useState('')
  const [catalogModeFilter, setCatalogModeFilter] = useState<string>('all')
  const [editingService, setEditingService] = useState<any | null>(null)

  // Category editor
  const [catForm, setCatForm] = useState<{
    id?: string
    slug: string
    name: string
    description: string
    sortOrder: number
    isActive: boolean
  }>({ slug: '', name: '', description: '', sortOrder: 0, isActive: true })

  // New slot form
  const [slotChannel, setSlotChannel] = useState<'workshop' | 'mobile'>('workshop')
  const [slotDate, setSlotDate] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('12:00')
  const [windowLabel, setWindowLabel] = useState('Morning (09:00 – 12:00)')
  const [capacity, setCapacity] = useState(2)

  // Area form
  const [areaForm, setAreaForm] = useState<{
    id?: string
    postcodePrefix: string
    zoneName: string
    townsCovered: string
    travelSurchargeGbp: string
    minimumBookingGbp: string
    isActive: boolean
  }>({
    postcodePrefix: '',
    zoneName: '',
    townsCovered: '',
    travelSurchargeGbp: '0',
    minimumBookingGbp: '',
    isActive: true,
  })

  const filteredBookings = useMemo(() => {
    const q = bookingQuery.trim().toLowerCase()
    return bookings.filter((b) => {
      if (bookingChannelFilter !== 'all' && b.channel !== bookingChannelFilter) return false
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false
      if (!q) return true
      return [
        b.booking_reference,
        b.customer_name,
        b.customer_email,
        b.selected_service_title,
        b.service_postcode,
        b.bike_manufacturer,
        b.bike_model,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [bookings, bookingQuery, bookingChannelFilter, bookingStatusFilter])

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase()
    return catalog.filter((s) => {
      if (catalogModeFilter !== 'all' && s.operation_mode !== catalogModeFilter) return false
      if (!q) return true
      return [s.name, s.slug, s.short_description].join(' ').toLowerCase().includes(q)
    })
  }, [catalog, catalogQuery, catalogModeFilter])

  const notify = (type: 'ok' | 'err', text: string) => setMessage({ type, text })

  const saveBooking = async (b: any) => {
    setBusy(true)
    try {
      const res = await fetch('/api/admin/services', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_booking',
          bookingId: b.id,
          status: b.status,
          bookingKind: b.booking_kind,
          assignSlotId: b._assignSlotId || null,
          quotedLabourGbp: b.quoted_labour_gbp !== '' && b.quoted_labour_gbp !== null ? Number(b.quoted_labour_gbp) : null,
          partsEstimateGbp: b.parts_estimate_gbp !== '' && b.parts_estimate_gbp !== null ? Number(b.parts_estimate_gbp) : null,
          serviceNotes: b.service_notes || null,
          completedWorkSummary: b.completed_work_summary || null,
          partsUsedSummary: b.parts_used_summary || null,
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setBookings((prev) => prev.map((row) => (row.id === b.id ? data.booking : row)))
        setEditingBookingId(null)
        notify('ok', `Updated booking ${data.booking.booking_reference} (${data.booking.status}).`)
        router.refresh()
      } else {
        notify('err', data.error || 'Failed to update booking.')
      }
    } finally {
      setBusy(false)
    }
  }

  const emailBooking = async (b: any, kind: 'estimate' | 'awaiting_parts') => {
    setBusy(true)
    try {
      const res = await fetch('/api/admin/services', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'email_booking', bookingId: b.id, kind }),
      })
      const data = await res.json()
      if (res.ok && data.ok) notify('ok', `Email queued for ${b.customer_name}.`)
      else notify('err', data.error || 'Could not send the email.')
    } finally {
      setBusy(false)
    }
  }

  const updatePlan = async (plan: any) => {
    setBusy(true)
    try {
      const inclusions = Array.isArray(plan.inclusions_json)
        ? plan.inclusions_json
        : String(plan._inclusionsText || '')
            .split('\n')
            .map((l: string) => l.trim())
            .filter(Boolean)
      const exclusions = Array.isArray(plan.exclusions_json)
        ? plan.exclusions_json
        : String(plan._exclusionsText || '')
            .split('\n')
            .map((l: string) => l.trim())
            .filter(Boolean)

      const res = await fetch('/api/admin/services', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_plan',
          planId: plan.id,
          name: plan.name,
          tagline: plan.tagline,
          intendedCustomer: plan.intended_customer,
          recommendedFrequency: plan.recommended_frequency,
          pricingMode: plan.pricing_mode || 'quote_only',
          priceGbp: plan.price_gbp !== '' && plan.price_gbp !== null ? Number(plan.price_gbp) : null,
          isPriceConfirmed: Boolean(plan.is_price_confirmed),
          estimatedDurationMinutes:
            plan.estimated_duration_minutes !== '' && plan.estimated_duration_minutes !== null
              ? Number(plan.estimated_duration_minutes)
              : null,
          isDurationConfirmed: Boolean(plan.is_duration_confirmed),
          workshopCapabilityVerified: Boolean(plan.workshop_capability_verified),
          inclusions,
          exclusions,
          sortOrder: Number(plan.sort_order ?? 0),
          isActive: Boolean(plan.is_active),
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setPlans((prev) => prev.map((p) => (p.id === plan.id ? data.plan : p)))
        notify('ok', `Saved service plan "${plan.name}".`)
        router.refresh()
      } else {
        notify('err', data.error || 'Failed to save plan.')
      }
    } finally {
      setBusy(false)
    }
  }

  const saveService = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingService) return
    setBusy(true)
    try {
      const inclusions = String(editingService._inclusionsText ?? (editingService.inclusions_json || []).join('\n'))
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
      const exclusions = String(editingService._exclusionsText ?? (editingService.exclusions_json || []).join('\n'))
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)

      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upsert_service',
          id: editingService.id || undefined,
          categoryId: editingService.category_id || null,
          slug: editingService.slug,
          name: editingService.name,
          shortDescription: editingService.short_description,
          symptomsOrReasons: editingService.symptoms_or_reasons || null,
          workInvolves: editingService.work_involved,
          supportedBikeTypes: editingService.supported_bike_types?.length
            ? editingService.supported_bike_types
            : ['mtb'],
          operationMode: editingService.operation_mode || 'both',
          workshopCapabilityVerified: Boolean(editingService.workshop_capability_verified),
          mobileCapabilityVerified: Boolean(editingService.mobile_capability_verified),
          partsIncluded: Boolean(editingService.parts_included),
          partsNote: editingService.parts_note || null,
          pricingMode: editingService.pricing_mode || 'quote_only',
          workshopPriceGbp:
            editingService.workshop_price_gbp !== '' && editingService.workshop_price_gbp !== null
              ? Number(editingService.workshop_price_gbp)
              : null,
          mobilePriceGbp:
            editingService.mobile_price_gbp !== '' && editingService.mobile_price_gbp !== null
              ? Number(editingService.mobile_price_gbp)
              : null,
          isPriceConfirmed: Boolean(editingService.is_price_confirmed),
          estimatedDurationMinutes:
            editingService.estimated_duration_minutes !== '' &&
            editingService.estimated_duration_minutes !== null
              ? Number(editingService.estimated_duration_minutes)
              : null,
          isDurationConfirmed: Boolean(editingService.is_duration_confirmed),
          limitations: editingService.limitations || null,
          inclusions,
          exclusions,
          sortOrder: Number(editingService.sort_order ?? 0),
          isActive: Boolean(editingService.is_active),
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setCatalog((prev) => {
          const exists = prev.some((s) => s.id === data.service.id)
          return exists
            ? prev.map((s) => (s.id === data.service.id ? data.service : s))
            : [...prev, data.service]
        })
        setEditingService(null)
        notify('ok', `Saved service "${data.service.name}".`)
        router.refresh()
      } else {
        notify('err', data.error || 'Failed to save service.')
      }
    } finally {
      setBusy(false)
    }
  }

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upsert_category',
          ...catForm,
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setCategories((prev) => {
          const exists = prev.some((c) => c.id === data.category.id)
          return exists
            ? prev.map((c) => (c.id === data.category.id ? data.category : c))
            : [...prev, data.category]
        })
        setCatForm({ slug: '', name: '', description: '', sortOrder: 0, isActive: true })
        notify('ok', `Saved category "${data.category.name}".`)
        router.refresh()
      } else {
        notify('err', data.error || 'Failed to save category.')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_slot',
          channel: slotChannel,
          slotDate,
          startTime,
          endTime,
          windowLabel,
          capacity,
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setSlots((prev) => [...prev, data.slot])
        setSlotDate('')
        notify('ok', 'Published new availability slot.')
        router.refresh()
      } else {
        notify('err', data.error || 'Failed to create slot.')
      }
    } finally {
      setBusy(false)
    }
  }

  const toggleSlot = async (slotId: string, isActive: boolean) => {
    const res = await fetch('/api/admin/services', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_slot', slotId, isActive }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setSlots((prev) => prev.map((s) => (s.id === slotId ? data.slot : s)))
    }
  }

  const handleUpsertArea = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upsert_area',
          id: areaForm.id || undefined,
          postcodePrefix: areaForm.postcodePrefix,
          zoneName: areaForm.zoneName,
          townsCovered: areaForm.townsCovered || null,
          travelSurchargeGbp: Number(areaForm.travelSurchargeGbp || 0),
          minimumBookingGbp: areaForm.minimumBookingGbp ? Number(areaForm.minimumBookingGbp) : null,
          isActive: areaForm.isActive,
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setAreas((prev) => {
          const exists = prev.some((a) => a.id === data.area.id)
          return exists ? prev.map((a) => (a.id === data.area.id ? data.area : a)) : [...prev, data.area]
        })
        setAreaForm({
          postcodePrefix: '',
          zoneName: '',
          townsCovered: '',
          travelSurchargeGbp: '0',
          minimumBookingGbp: '',
          isActive: true,
        })
        notify('ok', `Saved mobile coverage zone ${data.area.postcode_prefix}.`)
        router.refresh()
      } else {
        notify('err', data.error || 'Failed to save coverage zone.')
      }
    } finally {
      setBusy(false)
    }
  }

  const updateEnquiryStatus = async (enquiryId: string, status: string) => {
    const res = await fetch('/api/admin/services', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_area_enquiry', enquiryId, status }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setEnquiries((prev) => prev.map((e) => (e.id === enquiryId ? data.enquiry : e)))
    }
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-pb-border pb-4">
        {(
          [
            { id: 'bookings', label: `Bookings (${bookings.length})` },
            { id: 'catalog', label: `Service Catalogue (${catalog.length})` },
            { id: 'categories', label: `Categories (${categories.length})` },
            { id: 'plans', label: `Service Plans (${plans.length})` },
            { id: 'areas', label: `Mobile Areas (${areas.length})` },
            { id: 'slots', label: `Availability Slots (${slots.length})` },
            { id: 'enquiries', label: `Area Enquiries (${enquiries.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded text-xs uppercase tracking-[0.12em] border transition-colors ${
              tab === t.id
                ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                : 'border-pb-border text-av-mist hover:text-av-ivory'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {message && (
        <div
          className={`rounded border p-3 text-xs ${
            message.type === 'ok'
              ? 'border-av-accent/40 bg-av-accent/10 text-av-ivory'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* BOOKINGS TAB */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              value={bookingQuery}
              onChange={(e) => setBookingQuery(e.target.value)}
              placeholder="Search booking ref, customer, postcode, or bike..."
              className="flex-1 min-w-[220px] h-9 px-3 bg-av-abyss border border-pb-border rounded text-xs text-av-ivory"
            />
            <select
              value={bookingChannelFilter}
              onChange={(e) => setBookingChannelFilter(e.target.value as any)}
              className="h-9 px-3 bg-av-abyss border border-pb-border rounded text-xs text-av-ivory"
            >
              <option value="all">All Channels</option>
              <option value="workshop">Workshop Only</option>
              <option value="mobile">Mobile Only</option>
            </select>
            <select
              value={bookingStatusFilter}
              onChange={(e) => setBookingStatusFilter(e.target.value)}
              className="h-9 px-3 bg-av-abyss border border-pb-border rounded text-xs text-av-ivory"
            >
              <option value="all">All Statuses</option>
              {BOOKING_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {filteredBookings.length === 0 ? (
            <p className="text-xs text-av-mist">No bookings match the current filters.</p>
          ) : (
            filteredBookings.map((b) => {
              const isEditing = editingBookingId === b.id
              const matchingSlots = slots.filter(
                (s) => s.channel === b.channel && s.is_active && s.booked_count < s.capacity
              )
              return (
                <div
                  key={b.id}
                  className="rounded border border-pb-border bg-av-panel/70 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-av-accent">
                        {b.booking_reference} · {b.channel.toUpperCase()} ·{' '}
                        {b.booking_kind.replace(/_/g, ' ')}
                      </p>
                      <h3 className="text-base text-av-ivory mt-0.5">{b.selected_service_title}</h3>
                      <p className="text-xs text-av-mist">
                        {b.customer_name} · {b.customer_email} · {b.customer_phone || 'No phone'}
                      </p>
                      <p className="text-xs text-av-mist mt-0.5">
                        Bike: {b.bike_type} {b.bike_manufacturer} {b.bike_model}{' '}
                        {b.bike_serial_number ? `(S/N: ${b.bike_serial_number})` : ''}
                        {b.bike_id ? ' · Linked to Customer Garage' : ''}
                      </p>
                      {b.channel === 'mobile' && (
                        <p className="text-xs text-av-graphite mt-0.5">
                          Location: {b.service_address_line1}, {b.service_city}, {b.service_postcode}{' '}
                          {b.parking_access_notes ? `(${b.parking_access_notes})` : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded border border-pb-border text-[10px] uppercase tracking-[0.12em] text-av-accent">
                        {b.status.replace(/_/g, ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingBookingId(isEditing ? null : b.id)}
                        className="px-3 py-1.5 rounded border border-pb-border text-xs text-av-ivory hover:border-av-accent"
                      >
                        {isEditing ? 'Close' : 'Manage'}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-av-mist border-t border-pb-border/60 pt-2">
                    {b.issue_description}
                  </p>

                  {isEditing && (
                    <div className="border-t border-pb-border pt-4 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => emailBooking(b, 'estimate')}
                          className="px-3 py-1.5 rounded border border-pb-border text-av-ivory disabled:opacity-50"
                        >
                          Email saved estimate
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => emailBooking(b, 'awaiting_parts')}
                          className="px-3 py-1.5 rounded border border-pb-border text-av-ivory disabled:opacity-50"
                        >
                          Email: awaiting parts
                        </button>
                        <span className="text-av-mist">Save changes before emailing an estimate.</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-av-graphite mb-1">Status</label>
                          <select
                            value={b.status}
                            onChange={(e) =>
                              setBookings((prev) =>
                                prev.map((row) =>
                                  row.id === b.id ? { ...row, status: e.target.value } : row
                                )
                              )
                            }
                            className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                          >
                            {BOOKING_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-av-graphite mb-1">Assign Slot</label>
                          <select
                            value={b._assignSlotId ?? b.slot_id ?? ''}
                            onChange={(e) =>
                              setBookings((prev) =>
                                prev.map((row) =>
                                  row.id === b.id ? { ...row, _assignSlotId: e.target.value } : row
                                )
                              )
                            }
                            className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                          >
                            <option value="">Keep current / unassigned</option>
                            {matchingSlots.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.slot_date} — {s.window_label} ({s.capacity - s.booked_count} left)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-av-graphite mb-1">Quoted Labour (£)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={b.quoted_labour_gbp ?? ''}
                            onChange={(e) =>
                              setBookings((prev) =>
                                prev.map((row) =>
                                  row.id === b.id ? { ...row, quoted_labour_gbp: e.target.value } : row
                                )
                              )
                            }
                            className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                          />
                        </div>

                        <div>
                          <label className="block text-av-graphite mb-1">Parts Estimate (£)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={b.parts_estimate_gbp ?? ''}
                            onChange={(e) =>
                              setBookings((prev) =>
                                prev.map((row) =>
                                  row.id === b.id ? { ...row, parts_estimate_gbp: e.target.value } : row
                                )
                              )
                            }
                            className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-av-graphite mb-1">Internal Service Notes</label>
                          <textarea
                            rows={2}
                            value={b.service_notes ?? ''}
                            onChange={(e) =>
                              setBookings((prev) =>
                                prev.map((row) =>
                                  row.id === b.id ? { ...row, service_notes: e.target.value } : row
                                )
                              )
                            }
                            className="w-full p-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                          />
                        </div>
                        <div>
                          <label className="block text-av-graphite mb-1">
                            Completed Work Summary
                          </label>
                          <textarea
                            rows={2}
                            value={b.completed_work_summary ?? ''}
                            onChange={(e) =>
                              setBookings((prev) =>
                                prev.map((row) =>
                                  row.id === b.id
                                    ? { ...row, completed_work_summary: e.target.value }
                                    : row
                                )
                              )
                            }
                            className="w-full p-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                          />
                        </div>
                        <div>
                          <label className="block text-av-graphite mb-1">Parts Used</label>
                          <textarea
                            rows={2}
                            value={b.parts_used_summary ?? ''}
                            onChange={(e) =>
                              setBookings((prev) =>
                                prev.map((row) =>
                                  row.id === b.id ? { ...row, parts_used_summary: e.target.value } : row
                                )
                              )
                            }
                            className="w-full p-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => saveBooking(b)}
                        className="px-4 py-2 rounded bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] disabled:opacity-50"
                      >
                        Save Booking Changes
                      </button>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}

      {/* SERVICE CATALOGUE TAB */}
      {tab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3 flex-1">
              <input
                value={catalogQuery}
                onChange={(e) => setCatalogQuery(e.target.value)}
                placeholder="Search service name or slug..."
                className="flex-1 min-w-[200px] h-9 px-3 bg-av-abyss border border-pb-border rounded text-xs text-av-ivory"
              />
              <select
                value={catalogModeFilter}
                onChange={(e) => setCatalogModeFilter(e.target.value)}
                className="h-9 px-3 bg-av-abyss border border-pb-border rounded text-xs text-av-ivory"
              >
                <option value="all">All Operation Modes</option>
                <option value="both">Workshop &amp; Mobile</option>
                <option value="workshop_only">Workshop Only</option>
                <option value="mobile_only">Mobile Only</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingService({
                  category_id: categories[0]?.id || '',
                  slug: '',
                  name: '',
                  short_description: '',
                  symptoms_or_reasons: '',
                  work_involved: '',
                  supported_bike_types: ['mtb', 'road', 'gravel', 'emtb'],
                  operation_mode: 'both',
                  workshop_capability_verified: true,
                  mobile_capability_verified: true,
                  parts_included: false,
                  parts_note: 'Replacement parts and consumables are quoted separately.',
                  pricing_mode: 'quote_only',
                  workshop_price_gbp: '',
                  mobile_price_gbp: '',
                  is_price_confirmed: false,
                  estimated_duration_minutes: '',
                  is_duration_confirmed: false,
                  limitations: '',
                  sort_order: catalog.length + 1,
                  is_active: true,
                })
              }
              className="h-9 px-4 rounded bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em]"
            >
              + Add Service
            </button>
          </div>

          {editingService && (
            <form
              onSubmit={saveService}
              className="rounded border border-av-accent/40 bg-av-panel p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm text-av-ivory">
                  {editingService.id ? `Edit: ${editingService.name}` : 'Create New Service'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="text-av-mist hover:text-av-ivory"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-av-graphite mb-1">Service Name *</label>
                  <input
                    required
                    value={editingService.name}
                    onChange={(e) => setEditingService({ ...editingService, name: e.target.value })}
                    className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Slug *</label>
                  <input
                    required
                    value={editingService.slug}
                    onChange={(e) => setEditingService({ ...editingService, slug: e.target.value })}
                    className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Category</label>
                  <select
                    value={editingService.category_id ?? ''}
                    onChange={(e) =>
                      setEditingService({ ...editingService, category_id: e.target.value })
                    }
                    className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  >
                    <option value="">Uncategorised</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-av-graphite mb-1">Short Description *</label>
                  <input
                    required
                    value={editingService.short_description}
                    onChange={(e) =>
                      setEditingService({ ...editingService, short_description: e.target.value })
                    }
                    className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Symptoms / Reasons to Book</label>
                  <input
                    value={editingService.symptoms_or_reasons ?? ''}
                    onChange={(e) =>
                      setEditingService({ ...editingService, symptoms_or_reasons: e.target.value })
                    }
                    className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
              </div>

              <div>
                <label className="block text-av-graphite mb-1">What the Work Involves *</label>
                <textarea
                  required
                  rows={2}
                  value={editingService.work_involved}
                  onChange={(e) =>
                    setEditingService({ ...editingService, work_involved: e.target.value })
                  }
                  className="w-full p-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-av-graphite mb-1">Operation Mode</label>
                  <select
                    value={editingService.operation_mode}
                    onChange={(e) =>
                      setEditingService({ ...editingService, operation_mode: e.target.value })
                    }
                    className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  >
                    <option value="both">Workshop &amp; Mobile</option>
                    <option value="workshop_only">Workshop Only</option>
                    <option value="mobile_only">Mobile Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Pricing Mode</label>
                  <select
                    value={editingService.pricing_mode || 'quote_only'}
                    onChange={(e) =>
                      setEditingService({ ...editingService, pricing_mode: e.target.value })
                    }
                    className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  >
                    {PRICING_MODE_OPTIONS.map((pm) => (
                      <option key={pm.value} value={pm.value}>
                        {pm.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Workshop Price (£)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingService.workshop_price_gbp ?? ''}
                    onChange={(e) =>
                      setEditingService({ ...editingService, workshop_price_gbp: e.target.value })
                    }
                    className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Mobile Price (£)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingService.mobile_price_gbp ?? ''}
                    onChange={(e) =>
                      setEditingService({ ...editingService, mobile_price_gbp: e.target.value })
                    }
                    className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-av-mist">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.is_price_confirmed)}
                    onChange={(e) =>
                      setEditingService({ ...editingService, is_price_confirmed: e.target.checked })
                    }
                  />
                  Price Confirmed
                </label>
                <label className="flex items-center gap-2 text-av-mist">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.is_duration_confirmed)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        is_duration_confirmed: e.target.checked,
                      })
                    }
                  />
                  Duration Confirmed
                </label>
                <label className="flex items-center gap-2 text-av-mist">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.workshop_capability_verified)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        workshop_capability_verified: e.target.checked,
                      })
                    }
                  />
                  Workshop Verified
                </label>
                <label className="flex items-center gap-2 text-av-mist">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.mobile_capability_verified)}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        mobile_capability_verified: e.target.checked,
                      })
                    }
                  />
                  Mobile Verified
                </label>
                <label className="flex items-center gap-2 text-av-mist">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.is_active)}
                    onChange={(e) =>
                      setEditingService({ ...editingService, is_active: e.target.checked })
                    }
                  />
                  Active
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-av-graphite mb-1">Inclusions (1 per line)</label>
                  <textarea
                    rows={3}
                    value={
                      editingService._inclusionsText ??
                      (editingService.inclusions_json || []).join('\n')
                    }
                    onChange={(e) =>
                      setEditingService({ ...editingService, _inclusionsText: e.target.value })
                    }
                    className="w-full p-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Exclusions (1 per line)</label>
                  <textarea
                    rows={3}
                    value={
                      editingService._exclusionsText ??
                      (editingService.exclusions_json || []).join('\n')
                    }
                    onChange={(e) =>
                      setEditingService({ ...editingService, _exclusionsText: e.target.value })
                    }
                    className="w-full p-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
              </div>

              <div>
                <p className="text-av-graphite mb-1">Supported Bike Types</p>
                <div className="flex flex-wrap gap-3">
                  {SERVICE_BIKE_TYPES.map((bt) => {
                    const checked = (editingService.supported_bike_types || []).includes(bt.value)
                    return (
                      <label key={bt.value} className="flex items-center gap-1.5 text-av-mist">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const curr = editingService.supported_bike_types || []
                            const next = e.target.checked
                              ? [...curr, bt.value]
                              : curr.filter((v: string) => v !== bt.value)
                            setEditingService({ ...editingService, supported_bike_types: next })
                          }}
                        />
                        {bt.label}
                      </label>
                    )
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded bg-av-accent text-av-canvas uppercase tracking-[0.12em]"
              >
                Save Service
              </button>
            </form>
          )}

          {filteredCatalog.length === 0 ? (
            <p className="text-xs text-av-mist">
              No services found in database. Run migration 202612220002 or click &ldquo;+ Add Service&rdquo;.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredCatalog.map((svc) => (
                <div
                  key={svc.id}
                  className="rounded border border-pb-border bg-av-panel/60 p-4 flex flex-wrap items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-av-ivory">{svc.name}</p>
                      {!svc.is_active && (
                        <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-300 text-[10px] uppercase">
                          Inactive
                        </span>
                      )}
                      {!svc.is_price_confirmed && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] uppercase">
                          Unconfirmed Price
                        </span>
                      )}
                    </div>
                    <p className="text-av-mist mt-0.5">{svc.short_description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded border border-pb-border text-av-accent uppercase tracking-[0.12em]">
                      {svc.operation_mode.replace(/_/g, ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingService(svc)}
                      className="px-3 py-1.5 rounded border border-pb-border text-av-ivory hover:border-av-accent"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="space-y-6">
          <form
            onSubmit={saveCategory}
            className="rounded border border-pb-border bg-av-panel/70 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs"
          >
            <div>
              <label className="block text-av-graphite mb-1">Slug *</label>
              <input
                required
                value={catForm.slug}
                onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                placeholder="suspension"
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Name *</label>
              <input
                required
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                placeholder="Suspension & Droppers"
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Description</label>
              <input
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Sort Order</label>
              <input
                type="number"
                value={catForm.sortOrder}
                onChange={(e) => setCatForm({ ...catForm, sortOrder: Number(e.target.value) })}
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-9 px-4 rounded bg-av-accent text-av-canvas uppercase tracking-[0.12em]"
            >
              {catForm.id ? 'Update Category' : 'Add Category'}
            </button>
          </form>

          <div className="space-y-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="rounded border border-pb-border bg-av-panel/60 p-4 flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <p className="text-sm text-av-ivory">
                    #{c.sort_order} · {c.name} ({c.slug})
                  </p>
                  <p className="text-av-mist">{c.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCatForm({
                      id: c.id,
                      slug: c.slug,
                      name: c.name,
                      description: c.description || '',
                      sortOrder: c.sort_order,
                      isActive: Boolean(c.is_active),
                    })
                  }
                  className="px-3 py-1.5 rounded border border-pb-border text-av-ivory hover:border-av-accent"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PLANS TAB */}
      {tab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="rounded border border-pb-border bg-av-panel/70 p-5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-av-accent">
                    {plan.channel} · {plan.tier_code}
                  </p>
                  <h3 className="text-base text-av-ivory">{plan.name}</h3>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-[0.1em] ${
                    plan.is_price_confirmed && plan.is_active
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {plan.is_price_confirmed && plan.is_active
                    ? 'Active Commercial Offer'
                    : 'Unpublished Price'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-av-graphite mb-1">Pricing Mode</label>
                  <select
                    value={plan.pricing_mode || 'quote_only'}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) =>
                          p.id === plan.id ? { ...p, pricing_mode: e.target.value } : p
                        )
                      )
                    }
                    className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  >
                    {PRICING_MODE_OPTIONS.map((pm) => (
                      <option key={pm.value} value={pm.value}>
                        {pm.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Price (£ GBP)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={plan.price_gbp ?? ''}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) => (p.id === plan.id ? { ...p, price_gbp: e.target.value } : p))
                      )
                    }
                    className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Duration (mins)</label>
                  <input
                    type="number"
                    value={plan.estimated_duration_minutes ?? ''}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) =>
                          p.id === plan.id
                            ? { ...p, estimated_duration_minutes: e.target.value }
                            : p
                        )
                      )
                    }
                    className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
                <div>
                  <label className="block text-av-graphite mb-1">Recommended Interval</label>
                  <input
                    value={plan.recommended_frequency}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) =>
                          p.id === plan.id ? { ...p, recommended_frequency: e.target.value } : p
                        )
                      )
                    }
                    className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-1.5 text-av-mist">
                  <input
                    type="checkbox"
                    checked={Boolean(plan.is_price_confirmed)}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) =>
                          p.id === plan.id ? { ...p, is_price_confirmed: e.target.checked } : p
                        )
                      )
                    }
                  />
                  Price Confirmed
                </label>
                <label className="flex items-center gap-1.5 text-av-mist">
                  <input
                    type="checkbox"
                    checked={Boolean(plan.is_duration_confirmed)}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) =>
                          p.id === plan.id ? { ...p, is_duration_confirmed: e.target.checked } : p
                        )
                      )
                    }
                  />
                  Duration Confirmed
                </label>
                <label className="flex items-center gap-1.5 text-av-mist">
                  <input
                    type="checkbox"
                    checked={Boolean(plan.is_active)}
                    onChange={(e) =>
                      setPlans((prev) =>
                        prev.map((p) =>
                          p.id === plan.id ? { ...p, is_active: e.target.checked } : p
                        )
                      )
                    }
                  />
                  Active
                </label>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => updatePlan(plan)}
                className="px-4 py-2 rounded bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em]"
              >
                Save Plan
              </button>
            </div>
          ))}
        </div>
      )}

      {/* MOBILE AREAS TAB */}
      {tab === 'areas' && (
        <div className="space-y-6">
          <form
            onSubmit={handleUpsertArea}
            className="rounded border border-pb-border bg-av-panel/70 p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end text-xs"
          >
            <div>
              <label className="block text-av-graphite mb-1">Postcode Prefix *</label>
              <input
                required
                value={areaForm.postcodePrefix}
                onChange={(e) => setAreaForm({ ...areaForm, postcodePrefix: e.target.value })}
                placeholder="S44"
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Zone Name *</label>
              <input
                required
                value={areaForm.zoneName}
                onChange={(e) => setAreaForm({ ...areaForm, zoneName: e.target.value })}
                placeholder="Bolsover & East"
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Towns Covered</label>
              <input
                value={areaForm.townsCovered}
                onChange={(e) => setAreaForm({ ...areaForm, townsCovered: e.target.value })}
                placeholder="Bolsover, Sutton"
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Surcharge (£)</label>
              <input
                type="number"
                step="0.01"
                value={areaForm.travelSurchargeGbp}
                onChange={(e) => setAreaForm({ ...areaForm, travelSurchargeGbp: e.target.value })}
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Min Booking (£)</label>
              <input
                type="number"
                step="0.01"
                value={areaForm.minimumBookingGbp}
                onChange={(e) => setAreaForm({ ...areaForm, minimumBookingGbp: e.target.value })}
                className="w-full h-9 px-2.5 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-9 px-4 rounded bg-av-accent text-av-canvas uppercase tracking-[0.12em]"
            >
              {areaForm.id ? 'Update Zone' : 'Save Zone'}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {areas.map((a) => (
              <div
                key={a.id}
                className="rounded border border-pb-border bg-av-panel/60 p-4 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-av-accent">
                    {a.postcode_prefix} · {a.zone_name}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setAreaForm({
                        id: a.id,
                        postcodePrefix: a.postcode_prefix,
                        zoneName: a.zone_name,
                        townsCovered: a.towns_covered || '',
                        travelSurchargeGbp: String(a.travel_surcharge_gbp ?? 0),
                        minimumBookingGbp:
                          a.minimum_booking_gbp !== null ? String(a.minimum_booking_gbp) : '',
                        isActive: Boolean(a.is_active),
                      })
                    }
                    className="text-av-mist hover:text-av-ivory"
                  >
                    Edit
                  </button>
                </div>
                <p className="text-av-mist">{a.towns_covered}</p>
                <p className="text-av-graphite">
                  Surcharge: £{Number(a.travel_surcharge_gbp).toFixed(2)}
                  {a.minimum_booking_gbp !== null
                    ? ` · Min: £${Number(a.minimum_booking_gbp).toFixed(2)}`
                    : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SLOTS TAB */}
      {tab === 'slots' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateSlot}
            className="rounded border border-pb-border bg-av-panel/70 p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end text-xs"
          >
            <div>
              <label className="block text-av-graphite mb-1">Channel</label>
              <select
                value={slotChannel}
                onChange={(e) => setSlotChannel(e.target.value as 'workshop' | 'mobile')}
                className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
              >
                <option value="workshop">Workshop</option>
                <option value="mobile">Mobile</option>
              </select>
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Date *</label>
              <input
                type="date"
                required
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Start</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">End</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-av-graphite mb-1">Window Label</label>
              <input
                required
                value={windowLabel}
                onChange={(e) => setWindowLabel(e.target.value)}
                className="w-full h-9 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-9 px-4 rounded bg-av-accent text-av-canvas uppercase tracking-[0.12em]"
            >
              Publish Slot
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {slots.map((s) => (
              <div key={s.id} className="rounded border border-pb-border bg-av-panel/60 p-4 text-xs flex justify-between items-center">
                <div>
                  <p className="text-av-accent uppercase">
                    {s.channel} · {s.slot_date}
                  </p>
                  <p className="text-av-ivory mt-1">{s.window_label}</p>
                  <p className="text-av-mist mt-0.5">
                    Booked {s.booked_count} / {s.capacity}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSlot(s.id, !s.is_active)}
                  className="px-2.5 py-1 rounded border border-pb-border text-av-mist hover:text-av-ivory"
                >
                  {s.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AREA ENQUIRIES TAB */}
      {tab === 'enquiries' && (
        <div className="space-y-3">
          {enquiries.length === 0 ? (
            <p className="text-xs text-av-mist">No out-of-area enquiries yet.</p>
          ) : (
            enquiries.map((e) => (
              <div
                key={e.id}
                className="rounded border border-pb-border bg-av-panel/60 p-4 text-xs flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="text-av-accent">{e.postcode}</p>
                  <p className="text-av-ivory">
                    {e.email} {e.name ? `(${e.name})` : ''}
                  </p>
                  <p className="text-av-graphite">
                    {new Date(e.created_at).toLocaleString('en-GB')}
                  </p>
                </div>
                <select
                  value={e.status}
                  onChange={(ev) => updateEnquiryStatus(e.id, ev.target.value)}
                  className="h-8 px-2 bg-av-abyss border border-pb-border rounded text-av-ivory"
                >
                  {['new', 'reviewed', 'notified', 'closed'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
