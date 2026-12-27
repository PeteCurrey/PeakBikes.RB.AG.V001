import React from 'react'
import Link from 'next/link'
import type { SupabaseClient } from '@supabase/supabase-js'
import { formatSlotTime, gbp, londonDate } from '@/lib/services/shared'

/** The start of today in the UK, as a moment in time. */
export function startOfUkDay(now = new Date()): string {
  const day = londonDate(now)
  const noon = new Date(`${day}T12:00:00Z`)
  const offset = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hourCycle: 'h23' }).format(noon)) - 12
  return new Date(Date.parse(`${day}T00:00:00Z`) - offset * 3600_000).toISOString()
}

/** What needs doing today. A figure that cannot be read shows as a dash, never as zero. */
export async function TodayPanel({ db }: { db: SupabaseClient }) {
  const today = londonDate(new Date())
  const [paid, toPack, due, estimates] = await Promise.all([
    db.from('orders').select('total_gbp').in('payment_status', ['paid', 'partially_refunded']).gte('confirmed_at', startOfUkDay()).limit(1000),
    db.from('orders').select('id', { count: 'exact', head: true }).in('status', ['confirmed', 'partially_fulfilled']),
    db.from('service_bookings').select('id, booking_reference, selected_service_title, starts_at, status')
      .eq('requested_date', today).not('status', 'in', '(cancelled,collected)').order('starts_at').limit(50),
    db.from('service_bookings').select('id', { count: 'exact', head: true }).eq('status', 'awaiting_approval'),
  ])

  const cards = [
    { label: 'Online orders paid today', value: paid.error ? '—' : gbp(paid.data.reduce((sum, o) => sum + Number(o.total_gbp), 0)), note: paid.error ? '' : `${paid.data.length} ${paid.data.length === 1 ? 'order' : 'orders'}`, href: '/admin/orders' },
    { label: 'Orders to send or hand over', value: toPack.error ? '—' : String(toPack.count), note: '', href: '/admin/orders' },
    { label: 'Workshop jobs due today', value: due.error ? '—' : String(due.data.length), note: '', href: '/admin/services' },
    { label: 'Estimates waiting on customers', value: estimates.error ? '—' : String(estimates.count), note: '', href: '/admin/services' },
  ]

  return (
    <section aria-label="Today" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="rounded-lg border border-line bg-surface p-4 transition-colors hover:border-brand/40">
            <div className="text-xs text-muted">{card.label}</div>
            <div className="mt-1.5 text-2xl tabular-nums text-ink">{card.value}</div>
            {card.note && <div className="mt-1 text-xs text-body">{card.note}</div>}
          </Link>
        ))}
      </div>
      {!due.error && due.data.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {due.data.map((job) => (
            <li key={job.id}>
              <Link href={`/admin/services/${job.id}`} className="flex min-h-11 flex-wrap items-center gap-x-4 px-4 py-2 text-sm hover:bg-sunken">
                <span className="w-14 tabular-nums text-ink">{job.starts_at ? formatSlotTime(job.starts_at) : 'Any'}</span>
                <span className="text-ink">{job.selected_service_title}</span>
                <span className="text-muted">{job.booking_reference}</span>
                <span className="ml-auto text-body">{String(job.status).replace(/_/g, ' ')}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
