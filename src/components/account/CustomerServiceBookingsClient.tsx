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
      <div className="border-b border-pb-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent mb-2">
            Workshop
          </p>
          <h1 className="text-2xl sm:text-3xl font-light text-av-ivory">Service Bookings</h1>
          <p className="text-sm text-av-mist mt-1">
            View upcoming appointments, pending booking requests, completed service reports, and bike service history.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/services/workshop-booking"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm border border-pb-border text-xs uppercase tracking-[0.12em] text-av-ivory hover:border-av-accent transition-colors"
          >
            Book Workshop
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          {mobileLive && (
            <Link
              href="/mobile-bike-shop/book"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] hover:bg-pb-orange-bright transition-colors"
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
            className={`px-3 py-1.5 rounded-sm border text-xs uppercase tracking-[0.11em] transition-colors ${
              filterTab === t.id
                ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                : 'border-pb-border text-av-mist hover:text-av-ivory'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="rounded-sm border border-av-accent/40 bg-av-accent/10 p-3 text-xs text-av-ivory">
          {feedback}
        </div>
      )}

      {visibleBookings.length === 0 ? (
        <div className="rounded-sm border border-pb-border bg-av-panel/60 p-8 text-center space-y-4">
          <Wrench className="h-8 w-8 text-av-accent mx-auto" />
          <h2 className="text-lg font-light text-av-ivory">
            {bookings.length === 0 ? 'No service bookings yet' : 'No bookings in this category'}
          </h2>
          <p className="text-xs text-av-mist max-w-md mx-auto">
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
                className="rounded-sm border border-pb-border bg-av-panel/70 p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-av-accent">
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
                    <h3 className="text-lg font-light text-av-ivory mt-1">
                      {bk.selected_service_title}
                    </h3>
                    <p className="text-xs text-av-mist mt-0.5">
                      {[bk.bike_manufacturer, bk.bike_model].filter(Boolean).join(' ') ||
                        bk.bike_type.toUpperCase()}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span className="px-2.5 py-1 rounded-sm border border-av-accent/30 bg-av-accent/10 text-[10px] uppercase tracking-[0.14em] text-av-accent">
                      {bk.status.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.12em] text-av-graphite">
                      {isConfirmedAppt ? 'Confirmed Appointment' : 'Booking Request'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-y border-pb-border/60 py-3">
                  <div className="flex items-center gap-2 text-av-mist">
                    <Calendar className="h-3.5 w-3.5 text-av-accent" />
                    <span>
                      {bk.requested_date || 'Flexible'} — {bk.requested_window || 'Window TBC'}
                    </span>
                  </div>
                  {bk.channel === 'mobile' && bk.service_postcode && (
                    <div className="flex items-center gap-2 text-av-mist">
                      <MapPin className="h-3.5 w-3.5 text-av-accent" />
                      <span>
                        {bk.service_address_line1}, {bk.service_city} ({bk.service_postcode})
                      </span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-av-mist">{bk.issue_description}</p>

                {bk.completed_work_summary && (
                  <div className="rounded-sm border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 space-y-1">
                    <p>
                      <strong className="font-normal uppercase tracking-[0.1em]">
                        Completed Work:{' '}
                      </strong>
                      {bk.completed_work_summary}
                    </p>
                    {bk.parts_used_summary && (
                      <p>
                        <strong className="font-normal uppercase tracking-[0.1em]">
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-pb-border text-xs text-av-accent hover:border-av-accent transition-colors"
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
                        className="px-3 py-1.5 rounded-sm border border-pb-border text-xs text-av-ivory hover:border-av-accent transition-colors"
                      >
                        Request Reschedule
                      </button>
                      <button
                        type="button"
                        disabled={busyId === bk.id}
                        onClick={() => handleCancel(bk.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-red-500/40 text-xs text-red-300 hover:bg-red-500/10 transition-colors"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Booking
                      </button>
                    </>
                  )}
                </div>

                {rescheduleId === bk.id && (
                  <div className="pt-3 border-t border-pb-border/60 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="h-10 px-3 bg-av-abyss border border-pb-border rounded-sm text-xs text-av-ivory"
                    />
                    <select
                      value={newWindow}
                      onChange={(e) => setNewWindow(e.target.value)}
                      className="h-10 px-3 bg-av-abyss border border-pb-border rounded-sm text-xs text-av-ivory"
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
                      className="h-10 px-4 rounded-sm bg-av-accent text-av-canvas text-xs uppercase tracking-[0.12em] disabled:opacity-50"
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
