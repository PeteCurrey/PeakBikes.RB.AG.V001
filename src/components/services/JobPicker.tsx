'use client'

import React, { useId, useMemo, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import {
  formatServiceDuration, formatServicePrice, isPackage, searchServices, type ServiceCategory, type WorkshopService,
} from '@/lib/services/shared'

/** The complaints people describe most. Each one searches the jobs' own symptoms. */
const COMMON_SYMPTOMS = ['Gears slipping', 'Brakes squealing', 'Spongy brakes', 'Creaking', 'Flat tyre', 'Wheel wobbles', 'Noisy chain', 'Stiff steering']

export function ServiceDetails({ service, partsHref }: { service: WorkshopService; partsHref?: string }) {
  return (
    <div className="grid gap-4 text-sm text-body sm:grid-cols-2">
      <div>
        <p className="font-medium text-ink">What is included</p>
        <ul className="mt-1.5 space-y-1">
          {service.included.map((item) => (
            <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />{item}</li>
          ))}
        </ul>
      </div>
      {service.extra.length > 0 && (
        <div>
          <p className="font-medium text-ink">What is extra</p>
          <ul className="mt-1.5 space-y-1">{service.extra.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      )}
      {partsHref && (
        <p className="sm:col-span-2">
          <a href={partsHref} className="font-medium text-brand underline underline-offset-4">Choose the part from our shop</a>, and pay for the part and this fitting together.
        </p>
      )}
    </div>
  )
}

function PriceAndTime({ service }: { service: WorkshopService }) {
  const time = formatServiceDuration(service)
  return (
    <div className="shrink-0 text-right">
      <p className="text-lg font-medium text-ink">{formatServicePrice(service)}</p>
      <p className="text-sm text-muted">{[time, service.priceType === 'free' ? null : 'parts extra'].filter(Boolean).join(', ')}</p>
    </div>
  )
}

interface JobPickerProps {
  services: WorkshopService[]
  categories: ServiceCategory[]
  /** In the booking form, jobs can be chosen. On the repairs page, each one links to a booking. */
  selected?: string[]
  onToggle?: (slug: string) => void
  bookHref?: (slug: string) => string
  initialQuery?: string
  /** Where the shop sells what a job fits, by the job's product type. */
  partsLinks?: Record<string, string>
}

type RowsProps = Pick<JobPickerProps, 'services' | 'selected' | 'onToggle' | 'bookHref' | 'partsLinks'>

function JobRows({ services, selected = [], onToggle, bookHref, partsLinks = {} }: RowsProps) {
  const [open, setOpen] = useState<string | null>(null)
  const inputId = useId()
  return (
    <ul className="divide-y divide-line rounded border border-line bg-surface">
      {services.map((service) => {
        const chosen = selected.includes(service.slug)
        const expanded = open === service.slug
        return (
          <li key={service.slug} className={chosen ? 'bg-sage' : ''}>
            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-medium text-ink">{service.name}</h3>
                  <p className="mt-0.5 text-sm text-body">{service.summary}</p>
                </div>
                <PriceAndTime service={service} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {onToggle ? (
                  <button type="button" className={`btn ${chosen ? 'btn-primary' : 'btn-secondary'} min-h-[44px]`} aria-pressed={chosen}
                    aria-label={`${chosen ? 'Chosen' : 'Choose'} ${service.name}`} onClick={() => onToggle(service.slug)}>
                    {chosen ? <><Check className="h-4 w-4" aria-hidden="true" />Chosen</> : 'Choose'}
                  </button>
                ) : (
                  <a href={bookHref!(service.slug)} className="btn btn-secondary min-h-[44px]" aria-label={`Book ${service.name}`}>Book</a>
                )}
                <button type="button" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ink underline underline-offset-4"
                  aria-expanded={expanded} aria-controls={`${inputId}-${service.slug}`} onClick={() => setOpen(expanded ? null : service.slug)}>
                  What is included<span className="sr-only"> in {service.name}</span>
                  <ChevronDown className={`h-4 w-4 ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
                {service.bookingMode === 'assessment_first' && <span className="text-sm text-muted">We assess it first, then you approve the price</span>}
              </div>
              {expanded && <div id={`${inputId}-${service.slug}`} className="mt-4 border-t border-line pt-4"><ServiceDetails service={service} partsHref={service.fits ? partsLinks[service.fits] : undefined} /></div>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** A plain list of jobs, each linking to a booking. */
export function JobList({ services, partsLinks, bookingPath }: { services: WorkshopService[]; partsLinks?: Record<string, string>; bookingPath: string }) {
  return <JobRows services={services} partsLinks={partsLinks} bookHref={(slug) => `${bookingPath}?service=${slug}`} />
}

export function JobPicker({ services, categories, selected = [], onToggle, bookHref, initialQuery = '', partsLinks = {} }: JobPickerProps) {
  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState('')
  const inputId = useId()
  const jobs = useMemo(() => services.filter((service) => !isPackage(service)), [services])
  const found = useMemo(() => {
    const matches = searchServices(jobs, query)
    return category ? matches.filter((service) => service.category === category) : matches
  }, [jobs, query, category])
  const used = categories.filter((item) => jobs.some((service) => service.category === item.slug))
  const browsing = !query.trim() && !category
  const shown = onToggle && browsing ? jobs.filter((service) => selected.includes(service.slug)) : found

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor={inputId} className="field-label">What is wrong, or what do you need?</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id={inputId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} className="field pl-11"
            placeholder="Such as gears slipping, or new chain" autoComplete="off"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Common problems">
          {COMMON_SYMPTOMS.map((symptom) => (
            <button key={symptom} type="button" className="chip" aria-pressed={query === symptom}
              onClick={() => { setQuery(query === symptom ? '' : symptom); setCategory('') }}>
              {symptom}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor={`${inputId}-category`} className="field-label">Or browse by type of work</label>
        <select id={`${inputId}-category`} className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{onToggle ? 'Choose a type of work' : 'All work'}</option>
          {used.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </select>
      </div>

      <p className="sr-only" role="status">{browsing && onToggle ? '' : `${found.length} jobs found`}</p>
      {!browsing && found.length === 0 && (
        <p className="rounded border border-line bg-surface p-5 text-body">
          Nothing matches that. Try another word, or book a free Bike Health Check and we will find out what is wrong.
        </p>
      )}

      {!onToggle && <h2 className="sr-only">Jobs and prices</h2>}
      {shown.length > 0 && (
        <JobRows services={shown} selected={selected} onToggle={onToggle} bookHref={bookHref} partsLinks={partsLinks} />
      )}
    </div>
  )
}

export function PackageCard({
  service, action, selected = false, href,
}: { service: WorkshopService; action: React.ReactNode; selected?: boolean; href?: string }) {
  return (
    <article className={`flex flex-col rounded border p-5 sm:p-6 ${selected ? 'border-brand bg-sage' : 'border-line bg-surface'}`}>
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-xl font-medium text-ink">{href ? <a href={href} className="underline-offset-4 hover:underline">{service.name}</a> : service.name}</h3>
        <PriceAndTime service={service} />
      </div>
      <p className="mt-2 text-body">{service.summary}</p>
      <div className="mb-5 mt-4 border-t border-line pt-4"><ServiceDetails service={service} /></div>
      <div className="mt-auto">{action}</div>
    </article>
  )
}
