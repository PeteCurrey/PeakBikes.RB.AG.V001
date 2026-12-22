import React from 'react'
import type { Metadata } from 'next'
import UnifiedBikeBuilder from '@/components/builder/UnifiedBikeBuilder'

export const metadata: Metadata = {
  title: 'AI Bike Builder & Compatibility Studio | Peak Bikes',
  description:
    'Configure your custom mountain bike build with live Peak Bikes stock, pricing, and verified mechanical compatibility checks.',
}

export default function BikeBuilderPage() {
  return <UnifiedBikeBuilder />
}
