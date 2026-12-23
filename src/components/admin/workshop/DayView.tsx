import React from 'react'
import { Link } from '@/lib/next-link'
import { formatSlotDay, formatSlotTime, londonDate, staffStatusLabel } from '@/lib/services/shared'

const shift = (day: string, by: number) => {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + by)
  return date.toISOString().slice(0, 10)
}

function JobRow({ job, detail }: { job: any; detail?: string }) {
  return (
    <li>
      <Link href={`/admin/services/${job.id}`} className="grid grid-cols-[4.5rem_1fr] gap-3 p-3.5 hover:bg-page sm:grid-cols-[4.5rem_1fr_auto]">
        <span className="font-medium text-ink">{job.starts_at ? formatSlotTime(job.starts_at) : '–'}</span>
        <span className="text-ink">{job.customer_name}<span className="block text-sm text-body">{job.selected_service_title}</span>{detail && <span className="block text-sm text-muted">{detail}</span>}</span>
        <span className="col-start-2 text-sm text-body sm:col-start-3 sm:text-right">{staffStatusLabel(job.status)}</span>
      </Link>
    </li>
  )
}

function Group({ title, jobs, empty, detail }: { title: string; jobs: any[]; empty: string; detail?: (job: any) => string }) {
  return (
    <section>
      <h2 className="mb-2 text-lg font-medium text-ink">{title} <span className="font-normal text-muted">{jobs.length}</span></h2>
      {jobs.length === 0 ? <p className="text-sm text-body">{empty}</p>
        : <ul className="divide-y divide-line rounded border border-line bg-white">{jobs.map((job) => <JobRow key={job.id} job={job} detail={detail?.(job)} />)}</ul>}
    </section>
  )
}

/** One day at a glance: who is doing what, what arrives, what leaves and what is stuck. */
export function DayView({ day, jobs, mechanics }: { day: string; jobs: any[]; mechanics: { id: string; name: string }[] }) {
  const onDay = jobs.filter((job) => (job.starts_at ? londonDate(new Date(job.starts_at)) : job.requested_date) === day)
    .sort((a, b) => String(a.starts_at ?? '9').localeCompare(String(b.starts_at ?? '9')))
  const requests = jobs.filter((job) => ['pending_review', 'rescheduled'].includes(job.status))
  const booked = onDay.filter((job) => !requests.includes(job))
  // Bikes already here carry on from one day to the next until they are finished
  const here = jobs.filter((job) => ['checked_in', 'assessing', 'awaiting_approval', 'in_progress', 'quality_check'].includes(job.status))
  const work = [...new Map([...booked.filter((job) => job.status !== 'ready_to_collect'), ...here].map((job) => [job.id, job])).values()]
  const missing = (job: any) => job.workshop_job_lines.filter((line: any) => line.line_type === 'part' && ['agreed', 'approved'].includes(line.status) && !line.stock_taken_at).map((line: any) => line.description).join(', ')
  const visits = booked.filter((job) => job.channel === 'mobile').sort((a, b) => String(a.service_postcode).localeCompare(String(b.service_postcode)))

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/admin/services?day=${shift(day, -1)}`} className="btn btn-secondary">Day before</Link>
        <h2 className="mx-2 text-xl font-medium text-ink">{formatSlotDay(day)}</h2>
        <Link href={`/admin/services?day=${shift(day, 1)}`} className="btn btn-secondary">Next day</Link>
        {day !== londonDate() && <Link href="/admin/services" className="btn btn-secondary">Today</Link>}
      </div>
      {requests.length > 0 && <Group title="Requests to answer" jobs={requests} empty="" detail={(job) => (job.requested_date ? `Asked for ${formatSlotDay(job.requested_date)}, ${job.requested_window ?? 'any time'}` : 'No date given')} />}
      <div className="grid gap-8 lg:grid-cols-2">
        {[...mechanics, { id: null, name: 'Not assigned' }].map((mechanic) => {
          const theirs = work.filter((job) => (job.mechanic_id ?? null) === mechanic.id)
          return mechanic.id === null && theirs.length === 0 ? null : <Group key={mechanic.id ?? 'none'} title={mechanic.name} jobs={theirs} empty="No jobs." />
        })}
      </div>
      <div className="grid gap-8 border-t border-line pt-8 lg:grid-cols-2">
        <Group title="Bikes arriving" jobs={booked.filter((job) => job.channel === 'workshop' && job.status === 'confirmed')} empty="No bikes are due." />
        <Group title="Ready to collect" jobs={jobs.filter((job) => job.status === 'ready_to_collect')} empty="No bikes are waiting to be collected." />
        <Group title="Waiting for parts" jobs={jobs.filter((job) => job.status === 'awaiting_parts')} empty="Nothing is waiting for parts." detail={missing} />
        <Group title="Mobile visits, by postcode" jobs={visits} empty="No visits." detail={(job) => [job.service_address_line1, job.service_postcode].filter(Boolean).join(', ')} />
      </div>
    </div>
  )
}
