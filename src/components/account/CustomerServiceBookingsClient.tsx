'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Bike, Calendar, MapPin, Wrench, XCircle } from 'lucide-react'
import { canCustomerModifyBooking, PREFERRED_WINDOWS } from '@/lib/services/shared'

interface BookingRow {
  id: string
  booking_reference: string
  channel: 'workshop' | 'mobile'
  booking_kind: string
  status: string
  bike_id: string | null
  bike_type: string
  bike_manufacturer: string | null
  bike_model: string | null
  selected_service_title: string
  issue_description: string
  requested_date: string | null
  requested_window: string | null
  service_postcode: string | null
  service_address_line1: string | null
  service_city: string | null
  service_notes: string | null
  completed_work_summary: string | null
  parts_used_summary: string | null
  created_at: string
}

type BookingFilterTab = 'all' | 'upcoming' | 'pending' | 'completed' | 'closed'

export function CustomerServiceBookingsClient({
  initialBookings,
  mobileLive = false,
}: {
  initialBookings: BookingRow[]
  mobileLive?: boolean
}) {
  const router = useRouter()
  const [bookings, setBookings] = useState<BookingRow[]>(initialBookings)
  const [filterTab, setFilterTab] = useState<BookingFilterTab>('all')
  const [rescheduleId, setRescheduleId] = useState<string | null>(null)
  const [newDate, setNewDate] = useState('')
  const [newWindow, setNewWindow] = useState<string>(PREFERRED_WINDOWS[0])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const counts = useMemo(
    () => ({
      all: bookings.length,
      upcoming: bookings.filter((b) => b.status === 'confirmed' || b.status === 'in_progress').length,
      pending: bookings.filter((b) => b.status === 'pending_review' || b.status === 'rescheduled').length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      closed: bookings.filter((b) => b.status === 'cancelled' || b.status === 'rejected').length,
    }),
    [bookings]
  )

  const visibleBookings = useMemo(() => {
    if (filterTab === 'upcoming') {
      return bookings.filter((b) => b.status === 'confirmed' || b.status === 'in_progress')
    }
    if (filterTab === 'pending') {
      return bookings.filter((b) => b.status === 'pending_review' || b.status === 'rescheduled')
    }
    if (filterTab === 'completed') {
      return bookings.filter((b) => b.status === 'completed')
    }
    if (filterTab === 'closed') {
      return bookings.filter((b) => b.status === 'cancelled' || b.status === 'rejected')
    }
    return bookings
  }, [bookings, filterTab])

  const handleCancel = async (id: string) => {
    setBusyId(id)
    setFeedback(null)
    try {
      const res = await fetch(`/api/services/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', reason: 'Cancelled by customer' }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setBookings((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b))
        )
        setFeedback('Booking cancelled and any reserved slot released.')
        router.refresh()
      } else {
        setFeedback(data.error || 'Unable to cancel booking.')
      }
    } finally {
      setBusyId(null)
    }
  }

  const handleReschedule = async (id: string) => {
    if (!newDate) return
    setBusyId(id)
    setFeedback(null)
    try {
      const res = await fetch(`/api/services/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reschedule',
          requestedDate: newDate,
          requestedWindow: newWindow,
        }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: 'rescheduled',
                  booking_kind: 'booking_request',
                  requested_date: newDate,
                  requested_window: newWindow,
                }
              : b
          )
        )
        setRescheduleId(null)
        setNewDate('')
        setFeedback('Reschedule request submitted.')
        router.refresh()
      } else {
        setFeedback(data.error || 'Unable to reschedule booking.')
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-brand mb-2">
            Workshop
          </p>
          <h1 className="text-2xl sm:text-3xl font-light text-ink">Service Bookings</h1>
          <p className="text-sm text-body mt-1">
            View upcoming appointments, pending booking requests, completed service reports, and bike service history.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/services/workshop-booking"
            className="btn btn-secondary"
          >
            Book Workshop
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          {mobileLive && (
            <Link
              href="/mobile-bike-shop/book"
              className="btn btn-primary"
            >
              Book Mobile Service
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All (${counts.all})` },
            { id: 'upcoming', label: `Upcoming & Confirmed (${counts.upcoming})` },
            { id: 'pending', label: `Pending Requests (${counts.pending})` },
            { id: 'completed', label: `Completed (${counts.completed})` },
            { id: 'closed', label: `Cancelled & Rejected (${counts.closed})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilterTab(t.id)}
            className={`px-3 py-1.5 rounded-sm border text-sm transition-colors ${
              filterTab === t.id
                ? 'border-brand bg-brand/15 text-ink'
                : 'border-line text-body hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="rounded-sm border border-brand/40 bg-brand/10 p-3 text-sm text-ink">
          {feedback}
        </div>
      )}

      {visibleBookings.length === 0 ? (
        <div className="rounded-sm border border-line bg-surface p-8 text-center space-y-4">
          <Wrench className="h-8 w-8 text-brand mx-auto" />
          <h2 className="text-lg font-normal text-ink">
            {bookings.length === 0 ? 'No service bookings yet' : 'No bookings in this category'}
          </h2>
          <p className="text-sm text-body max-w-md mx-auto">
            Book your bike into our Chesterfield workshop and it will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((bk) => {
            const modifiable = canCustomerModifyBooking(bk.status)
            const isConfirmedAppt = bk.booking_kind === 'confirmed_appointment'
            return (
              <div
                key={bk.id}
                className="rounded-sm border border-line bg-surface p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm text-brand">
                      {bk.channel === 'mobile' ? (
                        <MapPin className="h-3.5 w-3.5" />
                      ) : (
                        <Wrench className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {bk.channel === 'mobile' ? 'Mobile Workshop' : 'Chesterfield Workshop'} ·{' '}
                        {bk.booking_reference}
                      </span>
                    </div>
                    <h3 className="text-lg font-normal text-ink mt-1">
                      {bk.selected_service_title}
                    </h3>
                    <p className="text-sm text-body mt-0.5">
                      {[bk.bike_manufacturer, bk.bike_model].filter(Boolean).join(' ') ||
                        bk.bike_type.toUpperCase()}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span className="px-2.5 py-1 rounded-sm border border-brand/30 bg-brand/10 text-sm text-brand">
                      {bk.status.replace(/_/g, ' ')}
                    </span>
                    <span className="text-sm text-muted">
                      {isConfirmedAppt ? 'Confirmed Appointment' : 'Booking Request'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm border-y border-line py-3">
                  <div className="flex items-center gap-2 text-body">
                    <Calendar className="h-3.5 w-3.5 text-brand" />
                    <span>
                      {bk.requested_date || 'Flexible'} — {bk.requested_window || 'Window TBC'}
                    </span>
                  </div>
                  {bk.channel === 'mobile' && bk.service_postcode && (
                    <div className="flex items-center gap-2 text-body">
                      <MapPin className="h-3.5 w-3.5 text-brand" />
                      <span>
                        {bk.service_address_line1}, {bk.service_city} ({bk.service_postcode})
                      </span>
                    </div>
                  )}
                </div>

                <p className="text-sm text-body">{bk.issue_description}</p>

                {bk.completed_work_summary && (
                  <div className="rounded-sm border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 space-y-1">
                    <p>
                      <strong className="font-normal">
                        Completed Work:{' '}
                      </strong>
                      {bk.completed_work_summary}
                    </p>
                    {bk.parts_used_summary && (
                      <p>
                        <strong className="font-normal">
                          Parts Used:{' '}
                        </strong>
                        {bk.parts_used_summary}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {bk.bike_id && (
                    <Link
                      href={`/account/bikes/${bk.bike_id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-line text-sm text-brand hover:border-brand transition-colors"
                    >
                      <Bike className="h-3.5 w-3.5" />
                      View Bike Service History
                    </Link>
                  )}

                  {modifiable && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === bk.id}
                        onClick={() => setRescheduleId(rescheduleId === bk.id ? null : bk.id)}
                        className="px-3 py-1.5 rounded-sm border border-line text-sm text-ink hover:border-brand transition-colors"
                      >
                        Request Reschedule
                      </button>
                      <button
                        type="button"
                        disabled={busyId === bk.id}
                        onClick={() => handleCancel(bk.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-red-500/40 text-sm text-red-700 hover:bg-red-500/10 transition-colors"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Booking
                      </button>
                    </>
                  )}
                </div>

                {rescheduleId === bk.id && (
                  <div className="pt-3 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="h-10 px-3 bg-surface border border-line rounded-sm text-sm text-ink"
                    />
                    <select
                      value={newWindow}
                      onChange={(e) => setNewWindow(e.target.value)}
                      className="h-10 px-3 bg-surface border border-line rounded-sm text-sm text-ink"
                    >
                      {PREFERRED_WINDOWS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!newDate || busyId === bk.id}
                      onClick={() => handleReschedule(bk.id)}
                      className="btn btn-primary"
                    >
                      Submit Reschedule
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
