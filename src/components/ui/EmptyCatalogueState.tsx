import React from 'react'
import { Link } from '@/lib/next-link'

export function EmptyCatalogueState({
  heading = 'Our online shop opens soon',
  message = 'Our product collection is being prepared. You can still book the workshop.',
}: {
  heading?: string
  message?: string
}) {
  return (
    <section aria-label={heading} className="wrap py-14 lg:py-20">
      <div className="rounded border border-line bg-surface p-6 sm:p-10">
        <h2 className="text-2xl font-medium text-ink">{heading}</h2>
        <p className="mt-2 max-w-2xl text-base text-body">{message}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/services/workshop-booking" className="btn btn-primary">Book a service</Link>
          <Link href="/info/contact" className="btn btn-secondary">Ask us about a bike or part</Link>
        </div>
      </div>
    </section>
  )
}
