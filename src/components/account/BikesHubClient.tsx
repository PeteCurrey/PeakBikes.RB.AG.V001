'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Bike,
  CheckCircle2,
  ChevronRight,
  Plus,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { BIKE_CATEGORIES, COMPONENT_CATEGORIES } from '@/lib/customer/bikes'
import { Photo } from '@/components/ui/Photo'

interface BikeRow {
  id: string
  ownership_reference: string
  manufacturer: string
  model: string
  model_year: number | null
  bike_category: string
  frame_size: string | null
  colour: string | null
  frame_serial_number: string | null
  purchase_source: string
  verification_status: string
  warranty_status: string
  is_primary: boolean
  image_url: string | null
  registration_date: string
}

interface EligibleOrder {
  id: string
  order_number: string
  created_at: string
  order_items: Array<{
    id: string
    product_id: string | null
    product_name: string
    variant_title: string
    products?: {
      name?: string
      image_url?: string | null
      brands?: { name?: string } | { name?: string }[] | null
    } | null
  }>
}

interface BikesHubClientProps {
  initialBikes: BikeRow[]
  eligibleOrders: EligibleOrder[]
}

const VERIFICATION_BADGES: Record<string, string> = {
  verified: 'border-emerald-500/40 text-emerald-700 bg-emerald-500/10',
  pending: 'border-amber-500/40 text-amber-800 bg-amber-500/10',
  requires_info: 'border-brand/40 text-brand bg-brand/10',
  rejected: 'border-red-500/40 text-red-700 bg-red-500/10',
}

export function BikesHubClient({ initialBikes, eligibleOrders }: BikesHubClientProps) {
  const router = useRouter()
  const [bikes, setBikes] = useState<BikeRow[]>(initialBikes)
  const [showWizard, setShowWizard] = useState(false)
  const [showCompare, setShowCompare] = useState(false)
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    initialBikes.slice(0, 3).map((b) => b.id)
  )
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdBike, setCreatedBike] = useState<BikeRow | null>(null)

  const [purchaseSource, setPurchaseSource] = useState<'peak_bikes' | 'external'>('peak_bikes')
  const [orderId, setOrderId] = useState('')
  const [orderItemId, setOrderItemId] = useState('')
  const [manufacturer, setManufacturer] = useState('')
  const [model, setModel] = useState('')
  const [modelYear, setModelYear] = useState('')
  const [bikeCategory, setBikeCategory] = useState('mtb')
  const [frameSize, setFrameSize] = useState('')
  const [colour, setColour] = useState('')
  const [serialNumber, setSerialNumber] = useState('')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [purchaseLocation, setPurchaseLocation] = useState('')
  const [originalRetailer, setOriginalRetailer] = useState('')
  const [notes, setNotes] = useState('')
  const [isPrimary, setIsPrimary] = useState(initialBikes.length === 0)
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [components, setComponents] = useState<
    Array<{ category: string; manufacturer: string; model: string; serial_number: string }>
  >([])

  const selectedOrder = eligibleOrders.find((o) => o.id === orderId)

  const selectOrderItem = (oId: string, item: EligibleOrder['order_items'][number]) => {
    setOrderId(oId)
    setOrderItemId(item.id)
    const brandObj = Array.isArray(item.products?.brands)
      ? item.products?.brands[0]
      : item.products?.brands
    if (brandObj?.name && !manufacturer) setManufacturer(brandObj.name)
    if (item.product_name && !model) setModel(item.product_name)
    const ord = eligibleOrders.find((o) => o.id === oId)
    if (ord?.created_at && !purchaseDate) {
      setPurchaseDate(String(ord.created_at).slice(0, 10))
    }
  }

  const addComponentRow = () => {
    setComponents((prev) => [
      ...prev,
      { category: 'fork', manufacturer: '', model: '', serial_number: '' },
    ])
  }

  const handleRegister = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const payload = {
        purchase_source: purchaseSource,
        order_id: purchaseSource === 'peak_bikes' ? orderId || null : null,
        order_item_id: purchaseSource === 'peak_bikes' ? orderItemId || null : null,
        manufacturer,
        model,
        model_year: modelYear ? Number(modelYear) : null,
        bike_category: bikeCategory,
        frame_size: frameSize || null,
        colour: colour || null,
        frame_serial_number: serialNumber || null,
        purchase_date: purchaseDate || null,
        purchase_location: purchaseLocation || null,
        original_retailer: originalRetailer || null,
        registration_notes: notes || null,
        is_primary: isPrimary,
        components: components
          .filter((c) => c.manufacturer.trim() && c.model.trim())
          .map((c) => ({ ...c, origin_type: 'original' as const })),
      }

      let res: Response
      if (proofFile) {
        const fd = new FormData()
        fd.append('payload', JSON.stringify(payload))
        fd.append('proofFile', proofFile)
        res = await fetch('/api/account/bikes', { method: 'POST', body: fd })
      } else {
        res = await fetch('/api/account/bikes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }

      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not register bike.')
        return
      }

      setCreatedBike(data.bike)
      setBikes((prev) => {
        const base = data.bike.is_primary ? prev.map((b) => ({ ...b, is_primary: false })) : prev
        return [data.bike, ...base]
      })
      setCompareIds((prev) => (prev.length < 3 ? [data.bike.id, ...prev] : prev))
      setStep(5)
      router.refresh()
    } catch {
      setError('Network error while registering bike.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSetPrimary = async (e: React.MouseEvent, bikeId: string) => {
    e.preventDefault()
    e.stopPropagation()
    const res = await fetch(`/api/account/bikes/${bikeId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_primary: true }),
    })
    if (res.ok) {
      setBikes((prev) => prev.map((b) => ({ ...b, is_primary: b.id === bikeId })))
      router.refresh()
    }
  }

  const comparedBikes = bikes.filter((b) => compareIds.includes(b.id)).slice(0, 3)

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-sm text-brand">My Ownership</p>
          <h1 className="text-2xl sm:text-3xl tracking-tight text-ink mt-1">
            My Bikes &amp; Digital Garage
          </h1>
          <p className="text-sm text-body mt-1">
            Register your bikes, track warranty status, manage components, and maintain service history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {bikes.length >= 2 && (
            <button
              type="button"
              onClick={() => setShowCompare((v) => !v)}
              className="btn btn-secondary"
            >
              <span>{showCompare ? 'Hide Comparison' : 'Compare Bikes'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowWizard((v) => !v)
              setStep(1)
              setError(null)
              setCreatedBike(null)
            }}
            className="btn btn-primary"
          >
            <Plus size={15} />
            <span>{showWizard ? 'Close Registration' : 'Register a Bike'}</span>
          </button>
        </div>
      </div>

      {showCompare && bikes.length >= 2 && (
        <section className="bg-surface border border-line rounded-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm text-brand">
                Compare Garage Specifications
              </h2>
              <p className="text-sm text-body mt-0.5">
                Select up to 3 bikes from your garage to compare side by side.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {bikes.map((b) => {
                const selected = compareIds.includes(b.id)
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() =>
                      setCompareIds((prev) =>
                        selected
                          ? prev.filter((id) => id !== b.id)
                          : prev.length < 3
                            ? [...prev, b.id]
                            : [...prev.slice(1), b.id]
                      )
                    }
                    className={`px-2.5 py-1 text-sm rounded-sm border ${
                      selected
                        ? 'border-brand text-ink bg-surface'
                        : 'border-line text-body'
                    }`}
                  >
                    {b.manufacturer} {b.model}
                  </button>
                )
              })}
            </div>
          </div>
          {comparedBikes.length >= 2 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line text-brand">
                    <th className="py-2 pr-4">Attribute</th>
                    {comparedBikes.map((b) => (
                      <th key={b.id} className="py-2 px-3 text-ink">
                        {b.manufacturer} {b.model}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-body">
                  {[
                    ['Reference', (b: BikeRow) => b.ownership_reference],
                    ['Category', (b: BikeRow) => b.bike_category.toUpperCase()],
                    ['Model Year', (b: BikeRow) => (b.model_year ? String(b.model_year) : '—')],
                    ['Frame Size', (b: BikeRow) => b.frame_size || '—'],
                    ['Colour', (b: BikeRow) => b.colour || '—'],
                    ['Serial Number', (b: BikeRow) => b.frame_serial_number || '—'],
                    ['Verification', (b: BikeRow) => b.verification_status.replace('_', ' ')],
                    ['Warranty', (b: BikeRow) => b.warranty_status.replace('_', ' ')],
                  ].map(([label, getter]) => (
                    <tr key={String(label)}>
                      <td className="py-2 pr-4 text-muted">{String(label)}</td>
                      {comparedBikes.map((b) => (
                        <td key={b.id} className="py-2 px-3 text-ink">
                          {(getter as (x: BikeRow) => string)(b)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showWizard && (
        <section className="bg-surface border border-line rounded-sm p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {[
              [1, '1. Identify'],
              [2, '2. Details'],
              [3, '3. Verification'],
              [4, '4. Components'],
              [5, '5. Confirmation'],
            ].map(([n, label]) => (
              <span
                key={String(n)}
                className={`px-2.5 py-1 rounded-sm border ${
                  step === n
                    ? 'border-brand text-ink bg-surface'
                    : 'border-line text-muted'
                }`}
              >
                {label}
              </span>
            ))}
          </div>

          {error && (
            <div className="p-3 border border-red-500/40 bg-red-500/10 text-red-700 text-sm rounded-sm">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPurchaseSource('peak_bikes')}
                  className={`p-4 text-left border rounded-sm transition-colors ${
                    purchaseSource === 'peak_bikes'
                      ? 'border-brand bg-surface'
                      : 'border-line bg-surface/40'
                  }`}
                >
                  <p className="text-sm text-ink font-semibold">
                    Purchased from Peak Bikes
                  </p>
                  <p className="text-sm text-body mt-1">
                    Reconcile directly against your Peak Bikes order history.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPurchaseSource('external')}
                  className={`p-4 text-left border rounded-sm transition-colors ${
                    purchaseSource === 'external'
                      ? 'border-brand bg-surface'
                      : 'border-line bg-surface/40'
                  }`}
                >
                  <p className="text-sm text-ink font-semibold">
                    Purchased Elsewhere
                  </p>
                  <p className="text-sm text-body mt-1">
                    Register an existing bike with serial number and optional proof of purchase.
                  </p>
                </button>
              </div>

              {purchaseSource === 'peak_bikes' && (
                <div className="space-y-3">
                  <label className="block text-sm text-body">
                    Select Peak Bikes Order
                  </label>
                  {eligibleOrders.length === 0 ? (
                    <p className="text-sm text-muted">
                      No Peak Bikes orders found on your account yet. Choose &ldquo;Purchased Elsewhere&rdquo; to register manually.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {eligibleOrders.map((ord) => (
                        <div key={ord.id} className="border border-line rounded-sm p-3 bg-surface space-y-2">
                          <div className="text-sm text-ink font-medium">
                            Order {ord.order_number} · {new Date(ord.created_at).toLocaleDateString('en-GB')}
                          </div>
                          <div className="grid gap-2">
                            {ord.order_items.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => selectOrderItem(ord.id, item)}
                                className={`text-left px-3 py-2 rounded-sm border text-sm ${
                                  orderItemId === item.id
                                    ? 'border-brand text-ink bg-surface'
                                    : 'border-line text-body hover:text-ink'
                                }`}
                              >
                                {item.product_name} — {item.variant_title}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedOrder && orderItemId && (
                    <p className="text-sm text-emerald-700">
                      Order {selectedOrder.order_number} linked for verification.
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  disabled={purchaseSource === 'peak_bikes' && (!orderId || !orderItemId)}
                  className="px-4 py-2 bg-brand text-white text-sm font-semibold rounded-sm disabled:opacity-40"
                >
                  Continue to Details
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-body mb-1">
                    Manufacturer *
                  </label>
                  <input
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                    placeholder="e.g. Santa Cruz"
                    className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-sm text-body mb-1">
                    Model *
                  </label>
                  <input
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="e.g. Bronson CC X01"
                    className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-sm text-body mb-1">
                    Model Year
                  </label>
                  <input
                    type="number"
                    value={modelYear}
                    onChange={(e) => setModelYear(e.target.value)}
                    placeholder="2025"
                    className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-sm text-body mb-1">
                    Category
                  </label>
                  <select
                    value={bikeCategory}
                    onChange={(e) => setBikeCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                  >
                    {BIKE_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-body mb-1">
                    Frame Serial Number
                  </label>
                  <input
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="Bottom bracket serial"
                    className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-sm text-body mb-1">
                    Frame Size / Colour
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={frameSize}
                      onChange={(e) => setFrameSize(e.target.value)}
                      placeholder="Size (e.g. L)"
                      className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                    />
                    <input
                      value={colour}
                      onChange={(e) => setColour(e.target.value)}
                      placeholder="Colour"
                      className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                    />
                  </div>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-body">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                />
                <span>Set as primary bike</span>
              </label>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 border border-line text-sm text-body rounded-sm"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  disabled={!manufacturer.trim() || !model.trim()}
                  className="px-4 py-2 bg-brand text-white text-sm font-semibold rounded-sm disabled:opacity-40"
                >
                  Continue to Verification
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-body mb-1">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-sm text-body mb-1">
                    Original Retailer
                  </label>
                  <input
                    value={purchaseSource === 'peak_bikes' ? 'Peak Bikes' : originalRetailer}
                    disabled={purchaseSource === 'peak_bikes'}
                    onChange={(e) => setOriginalRetailer(e.target.value)}
                    placeholder="Retailer name"
                    className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-sm text-body mb-1">
                    Purchase Location
                  </label>
                  <input
                    value={purchaseSource === 'peak_bikes' ? 'Peak Bikes Online' : purchaseLocation}
                    disabled={purchaseSource === 'peak_bikes'}
                    onChange={(e) => setPurchaseLocation(e.target.value)}
                    placeholder="City / Store"
                    className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-body mb-1">
                  Proof of Purchase / Receipt (Optional — PDF, PNG, JPEG up to 10MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                  className="text-sm text-body"
                />
                {purchaseSource === 'external' && (
                  <p className="text-sm text-muted mt-1">
                    Externally purchased bikes remain Pending Verification until reviewed by our team.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm text-body mb-1">
                  Ownership Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-surface border border-line rounded-sm text-sm text-ink"
                />
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 border border-line text-sm text-body rounded-sm"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-4 py-2 bg-brand text-white text-sm font-semibold rounded-sm"
                >
                  Continue to Components
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-body">
                  Optional: Record key components (fork, shock, drivetrain, brakes). You can also add or replace components later.
                </p>
                <button
                  type="button"
                  onClick={addComponentRow}
                  className="px-3 py-1.5 border border-line text-sm text-ink rounded-sm hover:border-brand"
                >
                  + Add Component
                </button>
              </div>

              {components.map((c, idx) => (
                <div key={idx} className="grid sm:grid-cols-4 gap-2 p-3 border border-line rounded-sm bg-surface">
                  <select
                    value={c.category}
                    onChange={(e) =>
                      setComponents((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, category: e.target.value } : row))
                      )
                    }
                    className="px-2 py-1.5 bg-surface border border-line rounded-sm text-sm text-ink"
                  >
                    {COMPONENT_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                  <input
                    value={c.manufacturer}
                    onChange={(e) =>
                      setComponents((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, manufacturer: e.target.value } : row))
                      )
                    }
                    placeholder="Manufacturer"
                    className="px-2 py-1.5 bg-surface border border-line rounded-sm text-sm text-ink"
                  />
                  <input
                    value={c.model}
                    onChange={(e) =>
                      setComponents((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, model: e.target.value } : row))
                      )
                    }
                    placeholder="Model"
                    className="px-2 py-1.5 bg-surface border border-line rounded-sm text-sm text-ink"
                  />
                  <input
                    value={c.serial_number}
                    onChange={(e) =>
                      setComponents((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, serial_number: e.target.value } : row))
                      )
                    }
                    placeholder="Serial (optional)"
                    className="px-2 py-1.5 bg-surface border border-line rounded-sm text-sm text-ink"
                  />
                </div>
              ))}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-4 py-2 border border-line text-sm text-body rounded-sm"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleRegister}
                  disabled={submitting}
                  className="px-5 py-2.5 bg-brand text-white text-sm font-semibold rounded-sm disabled:opacity-50"
                >
                  {submitting ? 'Registering Bike...' : 'Complete Registration'}
                </button>
              </div>
            </div>
          )}

          {step === 5 && createdBike && (
            <div className="p-5 border border-emerald-500/30 bg-emerald-500/5 rounded-sm space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 text-sm font-semibold">
                <CheckCircle2 size={18} />
                <span>Bike Registered — {createdBike.ownership_reference}</span>
              </div>
              <p className="text-sm text-body">
                {createdBike.manufacturer} {createdBike.model} is now in your digital garage. Baseline maintenance reminders have been initialised.
              </p>
              <Link
                href={`/account/bikes/${createdBike.id}`}
                className="inline-flex items-center gap-1.5 text-sm text-brand hover:underline"
              >
                <span>Open Bike Dossier</span>
                <ChevronRight size={14} />
              </Link>
            </div>
          )}
        </section>
      )}

      {bikes.length === 0 ? (
        <div className="bg-surface border border-line rounded-sm p-10 text-center space-y-4">
          <Bike className="mx-auto text-brand" size={32} />
          <div className="space-y-1">
            <h2 className="text-lg text-ink">No Bikes Registered Yet</h2>
            <p className="text-sm text-body max-w-md mx-auto">
              Register your Peak Bikes purchase or an existing bike to build a permanent digital ownership record, track warranties, and log servicing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWizard(true)}
            className="btn btn-primary"
          >
            <Plus size={14} />
            <span>Register Your First Bike</span>
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {bikes.map((bike) => (
            <Link
              key={bike.id}
              href={`/account/bikes/${bike.id}`}
              className="group bg-surface border border-line hover:border-brand/60 rounded-sm overflow-hidden transition-colors flex flex-col"
            >
              <div className="relative h-44 bg-surface border-b border-line flex items-center justify-center">
                {bike.image_url ? (
                  <Photo
                    src={bike.image_url}
                    alt={`${bike.manufacturer} ${bike.model}`}
                    className="absolute inset-0 h-full w-full object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                ) : (
                  <Bike size={40} className="text-muted" />
                )}
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="px-2 py-0.5 text-sm bg-night/90 text-ink border border-line rounded-sm">
                    {bike.ownership_reference}
                  </span>
                  {bike.is_primary && (
                    <span className="px-2 py-0.5 text-sm bg-brand text-white font-semibold rounded-sm">
                      Primary
                    </span>
                  )}
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm text-brand">
                        {bike.manufacturer} {bike.model_year ?? ''}
                      </p>
                      <h2 className="text-lg text-ink group-hover:text-brand transition-colors">
                        {bike.model}
                      </h2>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-sm border rounded-sm ${
                        VERIFICATION_BADGES[bike.verification_status] ??
                        'border-line text-body'
                      }`}
                    >
                      {bike.verification_status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-body">
                    <div>Size: {bike.frame_size || '—'}</div>
                    <div>Serial: {bike.frame_serial_number || 'Not recorded'}</div>
                  </div>
                </div>
                <div className="pt-3 border-t border-line flex items-center justify-between text-sm text-body">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-brand" />
                    <span>Warranty: {bike.warranty_status.replace('_', ' ')}</span>
                  </span>
                  <div className="flex items-center gap-3">
                    {!bike.is_primary && (
                      <button
                        type="button"
                        onClick={(e) => handleSetPrimary(e, bike.id)}
                        className="text-sm text-body hover:text-brand"
                      >
                        Set Primary
                      </button>
                    )}
                    <span className="inline-flex items-center gap-1 text-ink group-hover:text-brand">
                      <Wrench size={13} />
                      <span>Open Dossier</span>
                      <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
