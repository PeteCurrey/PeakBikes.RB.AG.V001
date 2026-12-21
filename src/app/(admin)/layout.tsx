import React from 'react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Peak Bikes | Commerce Admin',
  robots: { index: false, follow: false },
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-av-canvas text-av-ivory font-body">{children}</div>
}
