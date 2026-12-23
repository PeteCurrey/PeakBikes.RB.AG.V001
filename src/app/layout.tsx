import type { Metadata } from 'next'
import { workSans } from './fonts'
import { SITE_URL } from '@/config/site'
import '@/index.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Peak Bikes: bike shop and workshop in Chesterfield',
  description:
    'Peak Bikes. Bikes, components, clothing and accessories, and a workshop in Chesterfield.',
  icons: {
    icon: '/pb-favicon.svg',
    shortcut: '/pb-favicon.svg',
    apple: '/pb-favicon.svg',
  },
  openGraph: { siteName: 'Peak Bikes', locale: 'en_GB', type: 'website', images: ['/images/share.jpg'] },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={workSans.variable}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
