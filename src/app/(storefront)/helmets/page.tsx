import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function HelmetsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <PlpPage title="MTB Helmets & Protection" category="Helmets" />
    </Suspense>
  )
}
