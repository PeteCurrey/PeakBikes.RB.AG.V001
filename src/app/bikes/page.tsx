import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function BikesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-av-canvas" />}>
      <PlpPage title="All Mountain Bikes" />
    </Suspense>
  )
}
