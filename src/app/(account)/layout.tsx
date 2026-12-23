import type { Metadata } from 'next'

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Each visit needs its own security code, so nothing here is stored. */
export const dynamic = 'force-dynamic'

export default function AccountRootLayout({ children }: { children: React.ReactNode }) {
  return children
}
