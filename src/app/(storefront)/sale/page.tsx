import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function SalePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <PlpPage title="Seasonal Offers & Outlet" saleOnly={true} />
    </Suspense>
  )
}
