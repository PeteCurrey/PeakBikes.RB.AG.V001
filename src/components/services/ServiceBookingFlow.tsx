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
      <div className="rounded-[2px] border border-av-accent/40 bg-[#111A2E] p-8 sm:p-10 space-y-6">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="h-8 w-8 text-av-accent shrink-0 mt-1" />
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent mb-2">
              {isConfirmed ? 'Confirmed Appointment' : 'Booking Request Received'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-light text-av-ivory">
              Reference: {confirmation.bookingReference}
            </h2>
            <p className="text-sm text-av-mist mt-2 max-w-2xl">
              {isConfirmed
                ? `Your ${channel === 'mobile' ? 'mobile workshop' : 'Chesterfield workshop'} slot has been reserved.`
                : `Your ${channel === 'mobile' ? 'mobile' : 'workshop'} booking request has been logged. Our service team will confirm exact appointment timing and parts/labour estimate by email.`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-white/10 py-6 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-av-graphite">Service</p>
            <p className="text-av-ivory mt-1">{confirmation.selectedServiceTitle}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-av-graphite">
              {isConfirmed ? 'Confirmed Date & Window' : 'Preferred Date & Window'}
            </p>
            <p className="text-av-ivory mt-1">
              {confirmation.requestedDate || 'Flexible'} — {confirmation.requestedWindow || 'To be confirmed'}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-av-graphite">Status</p>
            <p className="text-av-accent mt-1 uppercase text-xs tracking-[0.14em]">
              {confirmation.status.replace(/_/g, ' ')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {customer ? (
            <Link
              href="/account/services"
              className="inline-flex items-center gap-2 rounded-[2px] bg-av-accent px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
            >
              Manage in My Account
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link
              href="/account/login"
              className="inline-flex items-center gap-2 rounded-[2px] border border-av-accent/60 bg-av-accent/15 px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors"
            >
              Sign In to Track Bookings
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <Link
            href={channel === 'mobile' ? '/mobile-bike-shop' : '/services'}
            className="inline-flex items-center gap-2 rounded-[2px] border border-white/20 px-5 py-3 text-xs uppercase tracking-[0.14em] text-av-mist hover:text-av-ivory transition-colors"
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
        <section className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Bike className="h-4 w-4 text-av-accent" />
              <h2 className="text-lg font-light text-av-ivory">1. Your Bicycle</h2>
            </div>
            {garageBikes.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setUseGarageBike(true)}
                  className={`px-3 py-1.5 rounded-[2px] border transition-colors ${
                    useGarageBike
                      ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                      : 'border-white/15 text-av-mist'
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
                  className={`px-3 py-1.5 rounded-[2px] border transition-colors ${
                    !useGarageBike
                      ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                      : 'border-white/15 text-av-mist'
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
                    className={`p-4 text-left rounded-[2px] border transition-colors ${
                      selected
                        ? 'border-av-accent bg-av-accent/10'
                        : 'border-white/10 bg-[#060A14]/60 hover:border-white/25'
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-[0.14em] text-av-accent">
                      {bike.ownershipReference}
                    </p>
                    <p className="text-sm text-av-ivory mt-1">
                      {bike.manufacturer} {bike.model}
                    </p>
                    <p className="text-xs text-av-mist mt-0.5 uppercase">
                      {bike.bikeCategory} {bike.modelYear ? `· ${bike.modelYear}` : ''}
                    </p>
                  </button>
                )
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                Bicycle Type *
              </label>
              <select
                required
                value={bikeType}
                onChange={(e) => setBikeType(e.target.value)}
                className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
              >
                {SERVICE_BIKE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                Manufacturer / Brand
              </label>
              <input
                type="text"
                value={bikeManufacturer}
                onChange={(e) => setBikeManufacturer(e.target.value)}
                placeholder="e.g. Santa Cruz, Trek, Specialized"
                className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                Model Name
              </label>
              <input
                type="text"
                value={bikeModel}
                onChange={(e) => setBikeModel(e.target.value)}
                placeholder="e.g. Bronson, Domane, Rail"
                className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Model Year
                </label>
                <input
                  type="number"
                  min={1970}
                  max={2100}
                  value={bikeYear}
                  onChange={(e) => setBikeYear(e.target.value)}
                  placeholder="2025"
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Frame Serial (Optional)
                </label>
                <input
                  type="text"
                  value={bikeSerialNumber}
                  onChange={(e) => setBikeSerialNumber(e.target.value)}
                  placeholder="Serial"
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Step 2: Service Package or Individual Repair */}
        <section className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Wrench className="h-4 w-4 text-av-accent" />
              <h2 className="text-lg font-light text-av-ivory">2. Service or Repair</h2>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSelectionMode('plan')}
                className={`px-3 py-1.5 rounded-[2px] border transition-colors ${
                  selectionMode === 'plan'
                    ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                    : 'border-white/15 text-av-mist'
                }`}
              >
                Service Plans
              </button>
              <button
                type="button"
                onClick={() => setSelectionMode('repair')}
                className={`px-3 py-1.5 rounded-[2px] border transition-colors ${
                  selectionMode === 'repair'
                    ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                    : 'border-white/15 text-av-mist'
                }`}
              >
                Individual Repair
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
                    className={`p-4 text-left rounded-[2px] border transition-colors ${
                      selected
                        ? 'border-av-accent bg-av-accent/10'
                        : 'border-white/10 bg-[#060A14]/60 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-av-ivory">{plan.name}</span>
                      <span className="text-xs text-av-accent">
                        {formatServicePrice(plan.priceGbp, plan.isPriceConfirmed, plan.pricingMode)}
                      </span>
                    </div>
                    <p className="text-xs text-av-mist mt-1.5">{plan.tagline}</p>
                  </button>
                )
              })}
            </div>
          ) : services.length > 0 ? (
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                Select Repair or Maintenance Item *
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
              >
                {services.map((svc) => (
                  <option key={svc.id} value={svc.id}>
                    {svc.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-xs text-av-mist">
              Describe the individual repair or diagnostic work you need in the description box below.
            </p>
          )}

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
              Describe the Issue or Work Required *
            </label>
            <textarea
              required
              rows={3}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Tell our mechanics what you've noticed (e.g. spongy rear brake, skipping gears in middle of cassette, tubeless refresh needed)..."
              className="w-full p-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
              Additional Bike Setup Notes (Optional)
            </label>
            <input
              type="text"
              value={bikeNotes}
              onChange={(e) => setBikeNotes(e.target.value)}
              placeholder="e.g. Tubeless setup, Di2/AXS battery charger included, specific pad compound preference"
              className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
            />
          </div>
        </section>

        {/* Step 3: Mobile Location (Mobile Only) */}
        {channel === 'mobile' && (
          <section className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-av-accent" />
              <h2 className="text-lg font-light text-av-ivory">3. Mobile Service Location</h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Service Postcode *
                </label>
                <input
                  type="text"
                  required
                  value={servicePostcode}
                  onChange={(e) => {
                    setServicePostcode(e.target.value)
                    setPostcodeStatus(null)
                  }}
                  placeholder="e.g. S41 7JD"
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
                />
              </div>
              <div className="sm:self-end">
                <button
                  type="button"
                  onClick={verifyMobilePostcode}
                  disabled={checkingPostcode || !servicePostcode.trim()}
                  className="h-11 px-5 rounded-[2px] border border-av-accent/60 bg-av-accent/15 text-xs uppercase tracking-[0.12em] text-av-ivory hover:bg-av-accent hover:text-av-canvas transition-colors"
                >
                  {checkingPostcode ? 'Checking...' : 'Verify Coverage'}
                </button>
              </div>
            </div>

            {postcodeStatus && (
              <p
                className={`text-xs p-3 rounded-[2px] border ${
                  postcodeStatus.covered
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                }`}
              >
                {postcodeStatus.message}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={serviceAddressLine1}
                  onChange={(e) => setServiceAddressLine1(e.target.value)}
                  placeholder="House number and street"
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Address Line 2 (Optional)
                </label>
                <input
                  type="text"
                  value={serviceAddressLine2}
                  onChange={(e) => setServiceAddressLine2(e.target.value)}
                  placeholder="Company / unit / estate"
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Town / City *
                </label>
                <input
                  type="text"
                  required
                  value={serviceCity}
                  onChange={(e) => setServiceCity(e.target.value)}
                  placeholder="e.g. Chesterfield"
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Parking & Access Notes
                </label>
                <input
                  type="text"
                  value={parkingAccessNotes}
                  onChange={(e) => setParkingAccessNotes(e.target.value)}
                  placeholder="Driveway space, gate code, office car park"
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
                />
              </div>
            </div>
          </section>
        )}

        {/* Step 4: Date & Appointment Slot */}
        <section className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-av-accent" />
            <h2 className="text-lg font-light text-av-ivory">
              {channel === 'mobile' ? '4. Appointment Date & Window' : '3. Workshop Date & Slot'}
            </h2>
          </div>

          {slots.length > 0 ? (
            <div className="space-y-3">
              <p className="text-xs text-av-mist">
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
                      className={`p-3.5 text-left rounded-[2px] border transition-colors ${
                        active
                          ? 'border-av-accent bg-av-accent/10'
                          : 'border-white/10 bg-[#060A14]/60 hover:border-white/25'
                      }`}
                    >
                      <p className="text-xs text-av-ivory">{slot.slotDate}</p>
                      <p className="text-xs text-av-accent mt-0.5">{slot.windowLabel}</p>
                      <p className="text-[11px] text-av-graphite mt-0.5">
                        {slot.remainingCapacity} slot{slot.remainingCapacity > 1 ? 's' : ''} remaining
                      </p>
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setSelectedSlotId('')}
                  className={`p-3.5 text-left rounded-[2px] border transition-colors ${
                    selectedSlotId === ''
                      ? 'border-av-accent bg-av-accent/10'
                      : 'border-white/10 bg-[#060A14]/60 hover:border-white/25'
                  }`}
                >
                  <p className="text-xs text-av-ivory">Request another date</p>
                  <p className="text-[11px] text-av-mist mt-0.5">
                    Submit a booking request for team confirmation
                  </p>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-[2px] border border-white/10 bg-[#060A14]/60 p-4 text-xs text-av-mist flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-av-accent shrink-0 mt-0.5" />
              <span>
                Live calendar slots are confirmed directly by our workshop coordinator. Choose your preferred date and window below to submit a <strong className="text-av-ivory font-normal">Booking Request</strong>.
              </span>
            </div>
          )}

          {selectedSlotId === '' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Preferred Date *
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                  Preferred Window
                </label>
                <select
                  value={requestedWindow}
                  onChange={(e) => setRequestedWindow(e.target.value)}
                  className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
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
        <section className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-light text-av-ivory">
              {channel === 'mobile' ? '5. Your Contact Details' : '4. Your Contact Details'}
            </h2>
            {!customer && (
              <Link
                href="/account/login"
                className="text-xs text-av-accent hover:underline"
              >
                Sign in to use your Peak Bikes Garage →
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-av-mist mb-1.5">
                Telephone *
              </label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="07..."
                className="w-full h-11 px-3 bg-[#060A14] border border-white/15 rounded-[2px] text-sm font-light text-av-ivory"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Summary Rail */}
      <aside className="lg:col-span-4 lg:sticky lg:top-28 rounded-[2px] border border-white/10 bg-[#111A2E] p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent mb-2">
            Booking Summary
          </p>
          <h3 className="text-xl font-light text-av-ivory">
            {channel === 'mobile' ? 'Peak Bikes Mobile' : 'Chesterfield Workshop'}
          </h3>
          <p className="text-xs text-av-mist mt-1">
            {channel === 'mobile'
              ? 'Delivered to your confirmed home or workplace address.'
              : 'Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD.'}
          </p>
        </div>

        <div className="space-y-3 border-y border-white/10 py-5 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-av-mist">Bicycle</span>
            <span className="text-av-ivory text-right">
              {[bikeManufacturer, bikeModel].filter(Boolean).join(' ') || bikeType.toUpperCase()}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-av-mist">Selected Work</span>
            <span className="text-av-ivory text-right">{selectedServiceTitle}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-av-mist">Booking Type</span>
            <span className="text-av-accent text-right text-xs uppercase tracking-[0.12em]">
              {selectedSlotId ? 'Confirmed Slot' : 'Booking Request'}
            </span>
          </div>
          {channel === 'mobile' && postcodeStatus?.checked && postcodeStatus.covered && (
            <div className="flex justify-between gap-3">
              <span className="text-av-mist">Travel Surcharge</span>
              <span className="text-av-ivory">
                {postcodeStatus.travelSurchargeGbp > 0
                  ? `£${postcodeStatus.travelSurchargeGbp.toFixed(2)}`
                  : '£0.00'}
              </span>
            </div>
          )}
        </div>

        <div className="text-xs text-av-mist flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-av-accent shrink-0 mt-0.5" />
          <span>
            Labour is quoted transparently before work begins. Replacement parts and consumables are always approved with you first.
          </span>
        </div>

        {error && (
          <div className="rounded-[2px] border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-12 rounded-[2px] bg-av-accent text-av-canvas text-xs font-normal uppercase tracking-[0.14em] hover:bg-pb-orange-bright transition-colors disabled:opacity-50"
        >
          {submitting
            ? 'Submitting...'
            : selectedSlotId
              ? 'Confirm Appointment'
              : 'Submit Booking Request'}
        </button>
      </aside>
    </form>
  )
}
