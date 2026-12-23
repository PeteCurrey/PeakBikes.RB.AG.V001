import React from 'react'
import type { Metadata } from 'next'
import { isPublicBrand } from '@/config/facts'
import { BUILDER_SLOTS } from '@/lib/chatbot/builder'
import { searchCatalogue } from '@/lib/storefront/catalogue'
import UnifiedBikeBuilder from '@/components/builder/UnifiedBikeBuilder'

export const metadata: Metadata = {
  title: 'Bike Builder | Peak Bikes',
  description:
    'Choose a bike and parts, see the price, and find out which specifications match and which need checking.',
  alternates: { canonical: '/builder' },
}

/** Enough of each kind to choose from, with what we can supply first. */
const EACH = 30

export default async function BikeBuilderPage() {
  const lists = await Promise.all([
    searchCatalogue({ types: ['bicycle'], kinds: ['full-suspension', 'hardtail', 'electric', 'electric-mtb'], limit: EACH }, true),
    ...BUILDER_SLOTS.map((slot) => searchCatalogue({ types: ['component'], kinds: slot.subcategories, limit: EACH }, true)),
  ])
  const products = [...new Map(lists.flatMap((list) => list.products).map((product) => [product.id, product])).values()]
  return <UnifiedBikeBuilder products={products.filter((product) => isPublicBrand(product.brand))} />
}
