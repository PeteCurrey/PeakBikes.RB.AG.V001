'use client'

import React from 'react'
import { JobPicker } from './JobPicker'
import type { ServiceCategory, WorkshopService } from '@/lib/services/shared'

/** The full list of single jobs, each with its price, linking to a booking. */
export function JobDirectory({ services, categories, bookingPath, initialQuery, partsLinks }: {
  services: WorkshopService[]; categories: ServiceCategory[]; bookingPath: string; initialQuery?: string; partsLinks?: Record<string, string>
}) {
  return <JobPicker services={services} categories={categories} initialQuery={initialQuery} partsLinks={partsLinks} bookHref={(slug) => `${bookingPath}?service=${slug}`} />
}
