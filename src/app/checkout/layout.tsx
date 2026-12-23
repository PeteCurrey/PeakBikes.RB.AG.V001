import React from 'react'
import type { Metadata } from 'next'
import { Link } from '@/lib/next-link'

export const metadata: Metadata = { robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

/** A short header, so nothing distracts from paying. The workshop stays one click away. */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link href="/" aria-label="Peak Bikes home">
            <img src="/peak-bikes-logo.png" alt="" className="h-8 w-auto object-contain brightness-0" />
          </Link>
          <nav aria-label="Leave checkout" className="flex items-center gap-1 text-sm font-semibold sm:gap-4">
            <Link href="/bikes" className="inline-flex min-h-[44px] items-center px-2 hover:text-brand">Keep shopping</Link>
            <Link href="/services/workshop-booking" className="inline-flex min-h-[44px] items-center px-2 text-brand hover:underline">Book a service</Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </>
  )
}
