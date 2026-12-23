import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'
import { JobPage } from '@/components/services/JobPage'
import { customerJob, findJob } from '@/lib/services/jobs'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

// The address is the key to this page, so it is never indexed or passed on to other sites
export const metadata: Metadata = { title: 'Your booking | Peak Bikes', robots: { index: false, follow: false }, referrer: 'no-referrer' }
export const dynamic = 'force-dynamic'

export default async function WorkshopJobPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { token } = await params
  const db = createSupabaseServiceClient()
  const job = db && (await findJob(db, { token }))
  if (!job) notFound()
  return <JobPage token={token} initialJob={await customerJob(db!, job)} justPaid={(await searchParams).paid === '1'} />
}
