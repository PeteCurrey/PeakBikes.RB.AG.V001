import React from 'react'
import { Link } from '@/lib/next-link'
import { formatSlotDay, isClosed, statusLabel } from '@/lib/services/shared'

/** A list only. Each booking opens the same page its email links to. */
export function CustomerServiceBookings({ bookings }: { bookings: any[] }) {
  const groups = [
    { title: 'Current', items: bookings.filter((booking) => !isClosed(booking.status)) },
    { title: 'Past', items: bookings.filter((booking) => isClosed(booking.status)) },
  ].filter((group) => group.items.length > 0)
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <h1 className="text-3xl font-medium text-ink">Workshop bookings</h1>
        <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
      </div>
      {groups.length === 0 && <p className="text-body">You have no workshop bookings yet.</p>}
      {groups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 text-xl font-medium text-ink">{group.title}</h2>
          <ul className="divide-y divide-line rounded border border-line bg-surface">
            {group.items.map((booking) => (
              <li key={booking.id}>
                <Link href={`/workshop/job/${booking.access_token}`} className="group flex flex-wrap items-center justify-between gap-3 p-5">
                  <span>
                    <span className="block font-medium text-ink group-hover:underline">{booking.selected_service_title}</span>
                    <span className="block text-sm text-body">{[booking.requested_date && formatSlotDay(booking.requested_date), booking.requested_window, booking.bike_manufacturer].filter(Boolean).join(', ')}</span>
                  </span>
                  <span className="text-ink">{statusLabel(booking.status)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
