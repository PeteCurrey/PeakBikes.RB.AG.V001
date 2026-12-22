import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function AccessoriesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F7F5]" />}>
      <PlpPage title="MTB Trail Accessories" category="Accessories" />
    </Suspense>
  )
}
