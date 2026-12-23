import { Suspense } from 'react'
import PlpPage from '@/views/PlpPage.jsx'

export default function ComponentsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-page" />}>
      <PlpPage title="MTB Components" category="Components" />
    </Suspense>
  )
}
