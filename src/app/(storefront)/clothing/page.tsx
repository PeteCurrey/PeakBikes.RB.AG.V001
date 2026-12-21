import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function ClothingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-av-canvas" />}>
      <PlpPage title="MTB Trail Clothing" category="Clothing" />
    </Suspense>
  )
}
