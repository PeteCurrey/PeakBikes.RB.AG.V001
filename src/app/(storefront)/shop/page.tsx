import type { Metadata } from 'next'
import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export const metadata: Metadata = {
  title: 'All Bikes, Parts and Clothing | Peak Bikes',
  description: 'Every bike, part, helmet and piece of clothing in the Peak Bikes shop in one list. Filter by type, brand and price.',
  alternates: { canonical: '/shop' },
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <PlpPage title="All products" />
    </Suspense>
  )
}
