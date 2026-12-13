import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function BikesSubcatPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-av-canvas" />}>
      <PlpPage />
    </Suspense>
  )
}
