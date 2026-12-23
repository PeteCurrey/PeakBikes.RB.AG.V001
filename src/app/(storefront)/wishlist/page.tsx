import type { Metadata } from 'next'
import WishlistPage from '@/views/WishlistPage.jsx'

export const metadata: Metadata = {
  title: 'Your Wishlist | Peak Bikes',
  description: 'The bikes and parts you have saved.',
  alternates: { canonical: '/wishlist' },
  robots: { index: false },
}

export default function Page() {
  return <WishlistPage />
}
