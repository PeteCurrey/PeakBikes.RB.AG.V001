import { notFound } from 'next/navigation'
import React from 'react'
import { JobCard } from '@/components/admin/workshop/JobCard'
import { requireAdminSession } from '@/lib/admin/auth'
import { findJob, jobMoney, partsForJob, slotsToMove } from '@/lib/services/jobs'
import { signPhotos } from '@/lib/services/photos'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminJobPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ part?: string }> }) {
  await requireAdminSession('orders:read')
  const db = createSupabaseServiceClient()
  const job = db && (await findJob(db, { id: (await params).id }))
  if (!job) notFound()

  const part = ((await searchParams).part ?? '').replace(/[^\w\s./-]/g, '').trim().slice(0, 80)
  const [mechanics, services, events, slots, bought, parts, photos] = await Promise.all([
    db!.from('workshop_mechanics').select('id, name').eq('is_active', true).order('name'),
    db!.from('service_catalog').select('id, name, workshop_price_gbp, price_type').eq('is_active', true).in('booking_mode', ['instant', 'assessment_first', 'staff_only']).order('name').limit(500),
    db!.from('service_booking_events').select('id, note, actor_type, created_at').eq('booking_id', job.id).order('created_at', { ascending: false }).limit(50),
    slotsToMove(db!, job).catch(() => []),
    partsForJob(db!, job),
    part ? findParts(db!, part) : [],
    signPhotos(db!, [...job.photo_paths, ...job.check_in_photo_paths, ...job.workshop_job_lines.flatMap((line: any) => line.photo_paths)]),
  ])
  return (
    <JobCard job={job} money={jobMoney(job)} mechanics={mechanics.data ?? []} services={services.data ?? []} events={events.data ?? []}
      slots={slots} bought={bought} parts={parts} partQuery={part} photos={photos} />
  )
}

/** Parts on the shop's own shelves, with how many are free to use. */
async function findParts(db: any, query: string) {
  const [byProduct, bySku] = await Promise.all([
    db.from('product_variants').select('id, sku, title, price_gbp, products!inner ( name )').ilike('products.name', `%${query}%`).limit(15),
    db.from('product_variants').select('id, sku, title, price_gbp, products!inner ( name )').ilike('sku', `%${query}%`).limit(15),
  ])
  const found = [...new Map([...(byProduct.data ?? []), ...(bySku.data ?? [])].map((row: any) => [row.id, row])).values()] as any[]
  if (found.length === 0) return []
  const { data: levels } = await db.from('inventory_levels').select('variant_id, available_to_sell').in('variant_id', found.map((row) => row.id))
  return found.map((row) => ({
    id: row.id, sku: row.sku, name: [row.products.name, row.title !== 'Default' ? row.title : null].filter(Boolean).join(', '), priceGbp: Number(row.price_gbp),
    stock: (levels ?? []).filter((level: any) => level.variant_id === row.id).reduce((sum: number, level: any) => sum + level.available_to_sell, 0),
  }))
}
