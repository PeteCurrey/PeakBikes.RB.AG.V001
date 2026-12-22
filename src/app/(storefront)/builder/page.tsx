import React from 'react'
import type { Metadata } from 'next'
import UnifiedBikeBuilder from '@/components/builder/UnifiedBikeBuilder'

export const metadata: Metadata = {
  title: 'Build Your Dream Bike | Peak Bikes',
  description:
    'Your bike, your specification. Choose, configure and verify components from live Peak Bikes stock with transparent pricing.',
}

export default function BikeBuilderPage() {
  return <UnifiedBikeBuilder />
}
