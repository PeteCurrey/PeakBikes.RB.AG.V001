import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function AccessoriesSubcatPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <PlpPage category="Accessories" />
    </Suspense>
  )
}
