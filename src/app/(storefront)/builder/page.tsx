import React from 'react'
import type { Metadata } from 'next'
import UnifiedBikeBuilder from '@/components/builder/UnifiedBikeBuilder'

export const metadata: Metadata = {
  title: 'Bike Builder | Peak Bikes',
  description:
    'Choose a bike and parts, see the price, and find out which specifications match and which need checking.',
}

export default function BikeBuilderPage() {
  return <UnifiedBikeBuilder />
}
