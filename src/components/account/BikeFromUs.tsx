import React from 'react'
import { Link } from '@/lib/next-link'
import { formatDay } from '@/lib/email/templates'
import { londonDate } from '@/lib/services/shared'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

/** What we have fitted to this bike and what is due next. Recorded facts only: nothing is guessed from age or use. */
export async function BikeFromUs({ bikeId, customerId }: { bikeId: string; customerId: string }) {
  const db = createSupabaseServiceClient()
  if (!db) return null
  const [{ data: jobs }, { data: tasks }] = await Promise.all([
    db.from('service_bookings').select('id, order_id, finished_at').eq('bike_id', bikeId).eq('customer_id', customerId)
      .in('status', ['collected', 'completed']).not('order_id', 'is', null).order('finished_at', { ascending: false }).limit(20),
    db.from('bike_maintenance_tasks').select('id, title, next_due_at').eq('bike_id', bikeId).eq('customer_id', customerId).neq('status', 'completed')
      .not('next_due_at', 'is', null).order('next_due_at').limit(1),
  ])
  const { data: items } = jobs?.length
    ? await db.from('order_items').select('id, order_id, product_id, product_name, variant_title, qty_ordered').in('order_id', jobs.map((job) => job.order_id))
        .eq('line_kind', 'product').not('service_id', 'is', null).is('cancelled_at', null)
    : { data: [] }
  const productIds = [...new Set((items ?? []).map((item) => item.product_id).filter(Boolean))]
  const { data: onSale } = productIds.length ? await db.from('products').select('id, slug').in('id', productIds).eq('status', 'published') : { data: [] }
  const next = tasks?.[0]
  if (!items?.length && !next) return null

  return (
    <section aria-label="From our workshop" className="mb-6 rounded border border-line bg-surface p-5">
      <h2 className="text-xl font-medium text-ink">From our workshop</h2>
      {next && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-base text-body">{next.title} {next.next_due_at.slice(0, 10) < londonDate() ? 'was due' : 'is due'} on {formatDay(next.next_due_at)}.</p>
          <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
        </div>
      )}
      {items && items.length > 0 && (
        <>
          <h3 className="mt-5 text-base font-medium text-ink">Parts we have fitted</h3>
          <ul className="mt-2 divide-y divide-line border-t border-line">
            {items.map((item) => {
              const product = onSale?.find((row) => row.id === item.product_id)
              const job = jobs!.find((row) => row.order_id === item.order_id)
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-base">
                  <span className="text-ink">{item.qty_ordered} × {item.product_name}{item.variant_title && item.variant_title !== 'Default' ? ` (${item.variant_title})` : ''}
                    {job?.finished_at && <span className="block text-sm text-body">Fitted {formatDay(job.finished_at)}</span>}
                  </span>
                  {product && <Link href={`/products/${product.slug}`} className="inline-flex min-h-[44px] items-center font-medium text-brand underline underline-offset-4">Buy it again</Link>}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
