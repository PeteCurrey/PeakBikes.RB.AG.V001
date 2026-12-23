import type { Metadata } from 'next'
import { workSans } from './fonts'
import '@/index.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://peak-bikes-rb-ag-v001.vercel.app'),
  title: 'Peak Bikes | Ride Further. Go Harder.',
  description:
    'Peak Bikes. Bikes, components, clothing and accessories, and a workshop in Chesterfield. Free delivery on orders of £50 or more.',
  icons: {
    icon: '/pb-favicon.svg',
    shortcut: '/pb-favicon.svg',
    apple: '/pb-favicon.svg',
  },
  openGraph: {
    title: 'Peak Bikes | Ride Further. Go Harder.',
    description: 'A bike shop and workshop in Chesterfield.',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={workSans.variable}>
      <body className="font-body antialiased">
        {children}
      </body>
    </html>
  )
}
