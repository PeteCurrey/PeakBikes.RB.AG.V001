'use client'

import React, { useState } from 'react'
import { Link } from '@/lib/next-link'
import {
  ArrowRight,
  Bike,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import {
  SERVICE_BIKE_TYPES,
  PREFERRED_WINDOWS,
  formatServicePrice,
  type AvailableServiceSlot,
  type ServiceCatalogItem,
  type ServicePlan,
} from '@/lib/services/shared'

export interface CustomerGarageBikeOption {
  id: string
  ownershipReference: string
  manufacturer: string
  model: string
  modelYear: number | null
  bikeCategory: string
  frameSerialNumber: string | null
}

interface ServiceBookingFlowProps {
  channel: 'workshop' | 'mobile'
  plans: ServicePlan[]
  services: ServiceCatalogItem[]
  slots: AvailableServiceSlot[]
  initialPlanSlug?: string
  initialServiceSlug?: string
  initialPostcode?: string
  customer?: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
    phone: string | null
  } | null
  garageBikes?: CustomerGarageBikeOption[]
}

export function ServiceBookingFlow({
  channel,
  plans,
  services,
  slots,
  initialPlanSlug,
  initialServiceSlug,
  initialPostcode,
  customer,
  garageBikes = [],
}: ServiceBookingFlowProps) {
  const matchedPlan = initialPlanSlug ? plans.find((p) => p.slug === initialPlanSlug) : undefined
  const matchedService = initialServiceSlug
    ? services.find((s) => s.slug === initialServiceSlug)
    : undefined

  // Bike state
  const [selectedGarageBikeId, setSelectedGarageBikeId] = useState<string>(
    garageBikes[0]?.id ?? ''
  )
  const [useGarageBike, setUseGarageBike] = useState<boolean>(garageBikes.length > 0)
  const [bikeType, setBikeType] = useState<string>(
    garageBikes[0]?.bikeCategory ?? 'mtb'
  )
  const [bikeManufacturer, setBikeManufacturer] = useState<string>(
    garageBikes[0]?.manufacturer ?? ''
  )
  const [bikeModel, setBikeModel] = useState<string>(garageBikes[0]?.model ?? '')
  const [bikeYear, setBikeYear] = useState<string>(
    garageBikes[0]?.modelYear ? String(garageBikes[0].modelYear) : ''
  )
  const [bikeSerialNumber, setBikeSerialNumber] = useState<string>(
    garageBikes[0]?.frameSerialNumber ?? ''
  )
  const [bikeNotes, setBikeNotes] = useState<string>('')

  // Service selection
  const [selectionMode, setSelectionMode] = useState<'plan' | 'repair'>(
    matchedService ? 'repair' : 'plan'
  )
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    matchedPlan?.id ?? plans[0]?.id ?? ''
  )
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    matchedService?.id ?? services[0]?.id ?? ''
  )
  const [issueDescription, setIssueDescription] = useState<string>('')

  // Schedule
  const [selectedSlotId, setSelectedSlotId] = useState<string>(slots[0]?.id ?? '')
  const [requestedDate, setRequestedDate] = useState<string>('')
  const [requestedWindow, setRequestedWindow] = useState<string>(PREFERRED_WINDOWS[0])

  // Mobile location
  const [servicePostcode, setServicePostcode] = useState<string>(initialPostcode ?? '')
  const [postcodeStatus, setPostcodeStatus] = useState<{
    checked: boolean
    covered: boolean
    message: string
    travelSurchargeGbp: number
  } | null>(null)
  const [checkingPostcode, setCheckingPostcode] = useState(false)
  const [serviceAddressLine1, setServiceAddressLine1] = useState('')
  const [serviceAddressLine2, setServiceAddressLine2] = useState('')
  const [serviceCity, setServiceCity] = useState('')
  const [parkingAccessNotes, setParkingAccessNotes] = useState('')

  // Customer details
  const defaultName = customer
    ? [customer.firstName, customer.lastName].filter(Boolean).join(' ')
    : ''
  const [customerName, setCustomerName] = useState(defaultName)
  const [customerEmail, setCustomerEmail] = useState(customer?.email ?? '')
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? '')

  // Submission state
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<{
    bookingReference: string
    bookingKind: string
    status: string
    requestedDate: string | null
    requestedWindow: string | null
    selectedServiceTitle: string
    travelSurchargeGbp: number
  } | null>(null)

  const handleSelectGarageBike = (id: string) => {
    setSelectedGarageBikeId(id)
    const found = garageBikes.find((b) => b.id === id)
    if (found) {
      setBikeType(found.bikeCategory)
      setBikeManufacturer(found.manufacturer)
      setBikeModel(found.model)
      setBikeYear(found.modelYear ? String(found.modelYear) : '')
      setBikeSerialNumber(found.frameSerialNumber ?? '')
    }
  }

  const verifyMobilePostcode = async () => {
    if (!servicePostcode.trim()) return
    setCheckingPostcode(true)
    try {
      const res = await fetch(
        `/api/services/areas/check?postcode=${encodeURIComponent(servicePostcode.trim())}`
      )
      const data = await res.json()
      setPostcodeStatus({
        checked: true,
        covered: Boolean(data.covered),
        message: data.message,
        travelSurchargeGbp: Number(data.area?.travelSurchargeGbp ?? 0),
      })
    } finally {
      setCheckingPostcode(false)
    }
  }

  const activePlan = plans.find((p) => p.id === selectedPlanId)
  const activeService = services.find((s) => s.id === selectedServiceId)
  const selectedServiceTitle =
    selectionMode === 'plan'
      ? activePlan
        ? `${activePlan.name} (${channel === 'mobile' ? 'Mobile' : 'Workshop'} Plan)`
        : 'Service Plan'
      : activeService?.name ?? 'Individual Repair'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const res = await fetch('/api/services/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          customerName,
          customerEmail,
          customerPhone,
          bikeId: useGarageBike && selectedGarageBikeId ? selectedGarageBikeId : null,
          bikeType,
          bikeManufacturer: bikeManufacturer || null,
          bikeModel: bikeModel || null,
          bikeYear: bikeYear ? Number(bikeYear) : null,
          bikeSerialNumber: bikeSerialNumber || null,
          bikeNotes: bikeNotes || null,
          servicePlanId: selectionMode === 'plan' ? activePlan?.id ?? null : null,
          serviceCatalogId: selectionMode === 'repair' ? activeService?.id ?? null : null,
          selectedServiceTitle,
          issueDescription,
          slotId: selectedSlotId || null,
          requestedDate: selectedSlotId ? null : requestedDate || null,
          requestedWindow: selectedSlotId ? null : requestedWindow || null,
          servicePostcode: channel === 'mobile' ? servicePostcode : null,
          serviceAddressLine1: channel === 'mobile' ? serviceAddressLine1 : null,
          serviceAddressLine2: channel === 'mobile' ? serviceAddressLine2 : null,
          serviceCity: channel === 'mobile' ? serviceCity : null,
          parkingAccessNotes: channel === 'mobile' ? parkingAccessNotes : null,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not submit booking. Please check your details.')
      } else {
        setConfirmation(data.booking)
      }
    } catch {
      setError('Network error while submitting your booking. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmation) {
    const isConfirmed = confirmation.bookingKind === 'confirmed_appointment'
    return (
      <div className="rounded border border-brand/40 bg-surface p-8 sm:p-10 space-y-6">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="h-8 w-8 text-brand shrink-0 mt-1" />
          <div>
            <p className="text-sm text-brand mb-2">
              {isConfirmed ? 'Confirmed Appointment' : 'Booking Request Received'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-light text-ink">
              Reference: {confirmation.bookingReference}
            </h2>
            <p className="text-sm text-body mt-2 max-w-2xl">
              {isConfirmed
                ? `Your ${channel === 'mobile' ? 'mobile workshop' : 'Chesterfield workshop'} slot has been reserved.`
                : `Your ${channel === 'mobile' ? 'mobile' : 'workshop'} booking request has been logged. Our service team will confirm exact appointment timing and parts/labour estimate by email.`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-line py-6 text-sm">
          <div>
            <p className="text-sm text-muted">Service</p>
            <p className="text-ink mt-1">{confirmation.selectedServiceTitle}</p>
          </div>
          <div>
            <p className="text-sm text-muted">
              {isConfirmed ? 'Confirmed Date & Window' : 'Preferred Date & Window'}
            </p>
            <p className="text-ink mt-1">
              {confirmation.requestedDate || 'Flexible'} — {confirmation.requestedWindow || 'To be confirmed'}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted">Status</p>
            <p className="text-brand mt-1 text-sm">
              {confirmation.status.replace(/_/g, ' ')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {customer ? (
            <Link
              href="/account/services"
              className="btn btn-primary"
            >
              Manage in My Account
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link
              href="/account/login"
              className="btn btn-secondary"
            >
              Sign In to Track Bookings
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <Link
            href={channel === 'mobile' ? '/mobile-bike-shop' : '/services'}
            className="btn btn-secondary"
          >
            Return to {channel === 'mobile' ? 'Mobile Bike Shop' : 'Services'}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 space-y-8">
        {/* Step 1: Bicycle Selection */}
        <section className="rounded border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex items-center gap-2.5">
              <Bike className="h-4 w-4 text-brand" />
              <h2 className="text-xl font-medium text-ink">1. Your bike</h2>
            </div>
            {garageBikes.length > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => setUseGarageBike(true)}
                  className={`min-h-[44px] rounded border px-4 transition-colors ${
                    useGarageBike
                      ? 'border-brand bg-brand/15 text-ink'
                      : 'border-line text-body'
                  }`}
                >
                  From My Garage ({garageBikes.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUseGarageBike(false)
                    setSelectedGarageBikeId('')
                  }}
                  className={`min-h-[44px] rounded border px-4 transition-colors ${
                    !useGarageBike
                      ? 'border-brand bg-brand/15 text-ink'
                      : 'border-line text-body'
                  }`}
                >
                  Another Bike
                </button>
              </div>
            )}
          </div>

          {useGarageBike && garageBikes.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {garageBikes.map((bike) => {
                const selected = selectedGarageBikeId === bike.id
                return (
                  <button
                    key={bike.id}
                    type="button"
                    onClick={() => handleSelectGarageBike(bike.id)}
                    className={`p-4 text-left rounded border transition-colors ${
                      selected
                        ? 'border-brand bg-brand/10'
                        : 'border-line bg-page hover:border-ink'
                    }`}
                  >
                    <p className="text-sm text-brand">
                      {bike.ownershipReference}
                    </p>
                    <p className="text-sm text-ink mt-1">
                      {bike.manufacturer} {bike.model}
                    </p>
                    <p className="text-sm text-body mt-0.5">
                      {bike.bikeCategory} {bike.modelYear ? `· ${bike.modelYear}` : ''}
                    </p>
                  </button>
                )
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="booking-bikeType" className="field-label">
                Type of bike *
              </label>
              <select
                id="booking-bikeType"
                required
                value={bikeType}
                onChange={(e) => setBikeType(e.target.value)}
                className="field"
              >
                {SERVICE_BIKE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="booking-bikeManufacturer" className="field-label">
                Make
              </label>
              <input
                id="booking-bikeManufacturer"
                type="text"
                value={bikeManufacturer}
                onChange={(e) => setBikeManufacturer(e.target.value)}
                placeholder="e.g. Santa Cruz, Trek, Specialized"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="booking-bikeModel" className="field-label">
                Model
              </label>
              <input
                id="booking-bikeModel"
                type="text"
                value={bikeModel}
                onChange={(e) => setBikeModel(e.target.value)}
                placeholder="e.g. Bronson, Domane, Rail"
                className="field"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="booking-bikeYear" className="field-label">
                  Year
                </label>
                <input
                id="booking-bikeYear"
                  type="number"
                  min={1970}
                  max={2100}
                  value={bikeYear}
                  onChange={(e) => setBikeYear(e.target.value)}
                  placeholder="2025"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="booking-bikeSerialNumber" className="field-label">
                  Frame number (optional)
                </label>
                <input
                id="booking-bikeSerialNumber"
                  type="text"
                  value={bikeSerialNumber}
                  onChange={(e) => setBikeSerialNumber(e.target.value)}
                  
                  className="field"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Step 2: Service Package or Individual Repair */}
        <section className="rounded border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Wrench className="h-4 w-4 text-brand" />
              <h2 className="text-xl font-medium text-ink">2. Service or repair</h2>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <button
                type="button"
                onClick={() => setSelectionMode('plan')}
                className={`min-h-[44px] rounded border px-4 transition-colors ${
                  selectionMode === 'plan'
                    ? 'border-brand bg-brand/15 text-ink'
                    : 'border-line text-body'
                }`}
              >
                Service plans
              </button>
              <button
                type="button"
                onClick={() => setSelectionMode('repair')}
                className={`min-h-[44px] rounded border px-4 transition-colors ${
                  selectionMode === 'repair'
                    ? 'border-brand bg-brand/15 text-ink'
                    : 'border-line text-body'
                }`}
              >
                Single repair
              </button>
            </div>
          </div>

          {selectionMode === 'plan' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {plans.map((plan) => {
                const selected = selectedPlanId === plan.id
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={`p-4 text-left rounded border transition-colors ${
                      selected
                        ? 'border-brand bg-brand/10'
                        : 'border-line bg-page hover:border-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-ink">{plan.name}</span>
                      <span className="text-sm text-brand">
                        {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                      </span>
                    </div>
                    <p className="text-sm text-body mt-1.5">{plan.tagline}</p>
                  </button>
                )
              })}
            </div>
          ) : services.length > 0 ? (
            <div>
              <label htmlFor="booking-selectedServiceId" className="field-label">
                Select Repair or Maintenance Item *
              </label>
              <select
                id="booking-selectedServiceId"
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="field"
              >
                {services.map((svc) => (
                  <option key={svc.id} value={svc.id}>
                    {svc.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-sm text-body">
              Describe the individual repair or diagnostic work you need in the description box below.
            </p>
          )}

          <div>
            <label htmlFor="booking-issueDescription" className="field-label">
              What needs doing? *
            </label>
            <textarea
                id="booking-issueDescription"
              required
              rows={3}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Tell our mechanics what you've noticed (e.g. spongy rear brake, skipping gears in middle of cassette, tubeless refresh needed)..."
              className="field py-3"
            />
          </div>

          <div>
            <label htmlFor="booking-bikeNotes" className="field-label">
              Anything else about the bike (optional)
            </label>
            <input
                id="booking-bikeNotes"
              type="text"
              value={bikeNotes}
              onChange={(e) => setBikeNotes(e.target.value)}
              placeholder="e.g. Tubeless setup, Di2/AXS battery charger included, specific pad compound preference"
              className="field"
            />
          </div>
        </section>

        {/* Step 3: Mobile Location (Mobile Only) */}
        {channel === 'mobile' && (
          <section className="rounded border border-line bg-surface p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-brand" />
              <h2 className="text-xl font-medium text-ink">3. Where to meet you</h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label htmlFor="booking-servicePostcode" className="field-label">
                  Service Postcode *
                </label>
                <input
                id="booking-servicePostcode"
                  type="text"
                  required
                  value={servicePostcode}
                  onChange={(e) => {
                    setServicePostcode(e.target.value)
                    setPostcodeStatus(null)
                  }}
                  placeholder="e.g. S41 7JD"
                  className="field"
                />
              </div>
              <div className="sm:self-end">
                <button
                  type="button"
                  onClick={verifyMobilePostcode}
                  disabled={checkingPostcode || !servicePostcode.trim()}
                  className="btn btn-secondary"
                >
                  {checkingPostcode ? 'Checking...' : 'Verify Coverage'}
                </button>
              </div>
            </div>

            {postcodeStatus && (
              <p
                className={`text-sm p-3 rounded border ${
                  postcodeStatus.covered
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-800'
                }`}
              >
                {postcodeStatus.message}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="booking-serviceAddressLine1" className="field-label">
                  Street Address *
                </label>
                <input
                id="booking-serviceAddressLine1"
                  type="text"
                  required
                  value={serviceAddressLine1}
                  onChange={(e) => setServiceAddressLine1(e.target.value)}
                  placeholder="House number and street"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="booking-serviceAddressLine2" className="field-label">
                  Address Line 2 (Optional)
                </label>
                <input
                id="booking-serviceAddressLine2"
                  type="text"
                  value={serviceAddressLine2}
                  onChange={(e) => setServiceAddressLine2(e.target.value)}
                  placeholder="Company / unit / estate"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="booking-serviceCity" className="field-label">
                  Town / City *
                </label>
                <input
                id="booking-serviceCity"
                  type="text"
                  required
                  value={serviceCity}
                  onChange={(e) => setServiceCity(e.target.value)}
                  placeholder="e.g. Chesterfield"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="booking-parkingAccessNotes" className="field-label">
                  Parking & Access Notes
                </label>
                <input
                id="booking-parkingAccessNotes"
                  type="text"
                  value={parkingAccessNotes}
                  onChange={(e) => setParkingAccessNotes(e.target.value)}
                  placeholder="Driveway space, gate code, office car park"
                  className="field"
                />
              </div>
            </div>
          </section>
        )}

        {/* Step 4: Date & Appointment Slot */}
        <section className="rounded border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-brand" />
            <h2 className="text-xl font-medium text-ink">
              {channel === 'mobile' ? '4. Date and time' : '3. Date and time'}
            </h2>
          </div>

          {slots.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-body">
                Select a live available slot below, or choose &ldquo;Request another date&rdquo; to submit a booking request.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {slots.slice(0, 8).map((slot) => {
                  const active = selectedSlotId === slot.id
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`p-3.5 text-left rounded border transition-colors ${
                        active
                          ? 'border-brand bg-brand/10'
                          : 'border-line bg-page hover:border-ink'
                      }`}
                    >
                      <p className="text-sm text-ink">{slot.slotDate}</p>
                      <p className="text-sm text-brand mt-0.5">{slot.windowLabel}</p>
                      <p className="text-sm text-muted mt-0.5">
                        {slot.remainingCapacity} slot{slot.remainingCapacity > 1 ? 's' : ''} remaining
                      </p>
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setSelectedSlotId('')}
                  className={`p-3.5 text-left rounded border transition-colors ${
                    selectedSlotId === ''
                      ? 'border-brand bg-brand/10'
                      : 'border-line bg-page hover:border-ink'
                  }`}
                >
                  <p className="text-sm text-ink">Request another date</p>
                  <p className="text-sm text-body mt-0.5">
                    Submit a booking request for team confirmation
                  </p>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded border border-line bg-page p-4 text-sm text-body flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <span>
                There are no open slots to pick right now. Tell us the date and time you would like and we will reply to confirm.
              </span>
            </div>
          )}

          {selectedSlotId === '' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="booking-requestedDate" className="field-label">
                  Date you would like *
                </label>
                <input
                id="booking-requestedDate"
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="booking-requestedWindow" className="field-label">
                  Time of day
                </label>
                <select
                id="booking-requestedWindow"
                  value={requestedWindow}
                  onChange={(e) => setRequestedWindow(e.target.value)}
                  className="field"
                >
                  {PREFERRED_WINDOWS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </section>

        {/* Step 5: Customer Details */}
        <section className="rounded border border-line bg-surface p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2 className="text-xl font-medium text-ink">
              {channel === 'mobile' ? '5. Your details' : '4. Your details'}
            </h2>
            {!customer && (
              <Link
                href="/account/login"
                className="text-sm text-brand hover:underline"
              >
                Sign in to use a saved bike
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="booking-customerName" className="field-label">
                Full name *
              </label>
              <input
                id="booking-customerName"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="booking-customerEmail" className="field-label">
                Email *
              </label>
              <input
                id="booking-customerEmail"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="booking-customerPhone" className="field-label">
                Phone *
              </label>
              <input
                id="booking-customerPhone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="07..."
                className="field"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Summary Rail */}
      <aside className="lg:col-span-4 lg:sticky lg:top-36 rounded border border-line bg-surface p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-sm text-brand mb-2">
            Your booking
          </p>
          <h3 className="text-xl font-normal text-ink">
            {channel === 'mobile' ? 'Peak Bikes Mobile' : 'Chesterfield Workshop'}
          </h3>
          <p className="text-sm text-body mt-1">
            {channel === 'mobile'
              ? 'Delivered to your confirmed home or workplace address.'
              : 'Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD.'}
          </p>
        </div>

        <div className="space-y-3 border-y border-line py-5 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-body">Bicycle</span>
            <span className="text-ink text-right">
              {[bikeManufacturer, bikeModel].filter(Boolean).join(' ') || (SERVICE_BIKE_TYPES.find((type) => type.value === bikeType)?.label ?? bikeType)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-body">Work</span>
            <span className="text-ink text-right">{selectedServiceTitle}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-body">Booking</span>
            <span className="text-brand text-right text-sm">
              {selectedSlotId ? 'Confirmed slot' : 'Request'}
            </span>
          </div>
          {channel === 'mobile' && postcodeStatus?.checked && postcodeStatus.covered && (
            <div className="flex justify-between gap-3">
              <span className="text-body">Travel Surcharge</span>
              <span className="text-ink">
                {postcodeStatus.travelSurchargeGbp > 0
                  ? `£${postcodeStatus.travelSurchargeGbp.toFixed(2)}`
                  : '£0.00'}
              </span>
            </div>
          )}
        </div>

        <div className="text-sm text-body flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-brand shrink-0 mt-0.5" />
          <span>
            We tell you the price before we start, and ask before we fit any parts.
          </span>
        </div>

        {error && (
          <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-12 rounded bg-brand text-white text-sm font-normal hover:bg-brand-dark transition-colors disabled:opacity-50"
        >
          {submitting
            ? 'Sending...'
            : selectedSlotId
              ? 'Confirm booking'
              : 'Send booking request'}
        </button>
      </aside>
    </form>
  )
}
