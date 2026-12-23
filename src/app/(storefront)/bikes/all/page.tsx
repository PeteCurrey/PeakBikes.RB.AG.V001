import type { Metadata } from 'next'
import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export const metadata: Metadata = {
  title: 'All Bikes | Filter & Compare Full Range | Peak Bikes',
  description:
    'Browse the complete Peak Bikes bicycle catalogue. Filter by wheel size, suspension travel, frame material, brand, price, and live UK stock.',
  alternates: {
    canonical: '/bikes/all',
  },
  openGraph: {
    title: 'All Bikes | Peak Bikes Catalogue',
    description:
      'Filter and compare every bike in our catalogue by type, wheel size, travel and price.',
    url: '/bikes/all',
    type: 'website',
  },
}

export default function AllBikesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-av-canvas" />}>
      <PlpPage title="All Bikes" bikesOnly />
    </Suspense>
  )
}
