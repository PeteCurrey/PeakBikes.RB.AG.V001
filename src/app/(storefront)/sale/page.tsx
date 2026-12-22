import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function SalePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F7F5]" />}>
      <PlpPage title="Mountain Bike Clearance & Deals" saleOnly={true} />
    </Suspense>
  )
}
