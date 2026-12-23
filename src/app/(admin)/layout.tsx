import React from 'react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Peak Bikes | Commerce Admin',
  robots: { index: false, follow: false },
}

/** Each visit needs its own security code, so nothing here is stored. */
export const dynamic = 'force-dynamic'

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-page text-ink">{children}</div>
}
