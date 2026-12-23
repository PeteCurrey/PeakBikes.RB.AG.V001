import React from 'react'
import { DayView } from '@/components/admin/workshop/DayView'
import { AreasEditor, HoursEditor, PricesEditor } from '@/components/admin/workshop/SetupEditors'
import { requireAdminSession } from '@/lib/admin/auth'
import { Link } from '@/lib/next-link'
import { formatSlotDay, isClosed, londonDate, staffStatusLabel } from '@/lib/services/shared'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

const TABS = [
  ['today', 'Day'], ['jobs', 'All jobs'], ['prices', 'Prices'], ['hours', 'Hours and staff'], ['areas', 'Mobile areas'],
] as const

export default async function AdminWorkshopPage({ searchParams }: { searchParams: Promise<{ tab?: string; day?: string; q?: string; show?: string }> }) {
  await requireAdminSession('orders:read')
  const query = await searchParams
  const tab = TABS.find(([key]) => key === query.tab)?.[0] ?? 'today'
  const db = createSupabaseServiceClient()
  const problem = <p className="text-ink">The workshop records could not be loaded. Please try again.</p>

  let body: React.ReactNode = problem
  if (db && tab === 'today') {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(query.day ?? '') ? query.day! : londonDate()
    const [jobs, mechanics] = await Promise.all([
      db.from('service_bookings').select('*, workshop_job_lines ( description, line_type, status, stock_taken_at )')
        .not('status', 'in', '(cancelled,rejected,collected,completed,pending_payment)').order('requested_date').limit(500),
      db.from('workshop_mechanics').select('id, name').order('name'),
    ])
    if (jobs.data && mechanics.data) body = <DayView day={day} jobs={jobs.data} mechanics={mechanics.data} />
  }
  if (db && tab === 'jobs') {
    const closed = query.show === 'closed'
    let request = db.from('service_bookings').select('id, booking_reference, customer_name, customer_email, selected_service_title, status, requested_date, channel, refund_due_gbp')
      .order('created_at', { ascending: false }).limit(200)
    const search = (query.q ?? '').replace(/[^\w\s@.'+-]/g, '').trim()
    if (search) request = request.or(['booking_reference', 'customer_name', 'customer_email'].map((column) => `${column}.ilike.%${search}%`).join(','))
    const { data } = await request
    if (data) {
      const rows = search ? data : data.filter((job: any) => (isClosed(job.status) && !job.refund_due_gbp) === closed)
      body = (
        <div className="space-y-4">
          <form className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="tab" value="jobs" />
            <div className="grow sm:max-w-sm"><label htmlFor="jobs-q" className="field-label">Name, email or reference</label><input id="jobs-q" name="q" defaultValue={search} className="field" /></div>
            <button className="btn btn-secondary">Search</button>
            <Link href={`/admin/services?tab=jobs${closed ? '' : '&show=closed'}`} className="btn btn-secondary">{closed ? 'Show open jobs' : 'Show closed jobs'}</Link>
          </form>
          {rows.length === 0 && <p className="text-body">No jobs to show.</p>}
          <ul className="divide-y divide-line rounded border border-line bg-white">
            {rows.map((job: any) => (
              <li key={job.id}>
                <Link href={`/admin/services/${job.id}`} className="grid gap-1 p-4 hover:bg-page sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:gap-4">
                  <span><span className="font-medium text-ink">{job.customer_name}</span><span className="block text-sm text-muted">{job.booking_reference}</span></span>
                  <span className="text-ink">{job.selected_service_title}<span className="block text-sm text-muted">{job.requested_date ? formatSlotDay(job.requested_date) : 'No date'}{job.channel === 'mobile' && ', mobile'}</span></span>
                  <span className="text-ink sm:text-right">{staffStatusLabel(job.status)}{job.refund_due_gbp && <span className="block text-sm font-medium text-red-700">Refund due</span>}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )
    }
  }
  if (db && tab === 'prices') {
    const [services, categories] = await Promise.all([
      db.from('service_catalog').select('*, service_categories ( name )').eq('is_active', true).order('sort_order').limit(1000),
      db.from('service_categories').select('id, name').order('sort_order'),
    ])
    if (services.data && categories.data) body = <PricesEditor services={services.data} categories={categories.data} />
  }
  if (db && tab === 'hours') {
    const [settings, hours, mechanics, shifts, closures, systems] = await Promise.all([
      db.from('workshop_settings').select('*').maybeSingle(), db.from('workshop_opening_hours').select('*').order('weekday'),
      db.from('workshop_mechanics').select('*').order('name'), db.from('workshop_shifts').select('*').order('weekday'),
      db.from('workshop_closures').select('*').gte('ends_on', londonDate()).order('starts_on'), db.from('workshop_ebike_systems').select('name').order('name'),
    ])
    if (settings.data && hours.data && mechanics.data && shifts.data && closures.data && systems.data) {
      body = <HoursEditor settings={settings.data} hours={hours.data} mechanics={mechanics.data} shifts={shifts.data} closures={closures.data} systems={systems.data.map((row: any) => row.name)} />
    }
  }
  if (db && tab === 'areas') {
    const [areas, enquiries] = await Promise.all([
      db.from('mobile_service_areas').select('*').order('postcode_prefix'),
      db.from('mobile_area_enquiries').select('*').order('created_at', { ascending: false }).limit(50),
    ])
    if (areas.data) body = <AreasEditor areas={areas.data} enquiries={enquiries.data ?? []} />
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium text-ink">Workshop</h1>
      <nav aria-label="Workshop" className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map(([key, label]) => <Link key={key} href={`/admin/services?tab=${key}`} aria-current={tab === key ? 'true' : undefined} className="chip shrink-0">{label}</Link>)}
      </nav>
      {body}
    </div>
  )
}
