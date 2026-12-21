import React from 'react'
import { Providers } from './providers'
import {
  getPublishedStorefrontBrands,
  getPublishedStorefrontProducts,
} from '@/lib/storefront/catalogue'

export const dynamic = 'force-dynamic'

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [prodRes, brandRes] = await Promise.all([
    getPublishedStorefrontProducts(),
    getPublishedStorefrontBrands(),
  ])

  return (
    <Providers
      initialProducts={prodRes.products}
      initialBrands={brandRes.brands}
      catalogueSource={prodRes.source}
    >
      {children}
    </Providers>
  )
}
