import type { Metadata } from 'next'
import { workSans } from './fonts'
import '@/index.css'

export const metadata: Metadata = {
  title: 'Peak Bikes | Ride Further. Go Harder.',
  description:
    'Peak Bikes. Precision mountain bikes, road bikes, clothing and accessories. Expert advice, free UK delivery on orders over £50.',
  icons: {
    icon: '/pb-favicon.svg',
    shortcut: '/pb-favicon.svg',
    apple: '/pb-favicon.svg',
  },
  openGraph: {
    title: 'Peak Bikes | Ride Further. Go Harder.',
    description: 'Precision bikes and cycling gear for every rider.',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={workSans.variable} style={{ background: '#0A1020' }}>
      <body className="font-body bg-av-canvas text-av-ivory font-light antialiased">
        {children}
      </body>
    </html>
  )
}
