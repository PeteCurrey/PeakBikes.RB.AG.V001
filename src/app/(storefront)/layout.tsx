import React from 'react'
import { Providers } from './providers'
import {
  getPublishedStorefrontBrands,
  getPublishedStorefrontProducts,
} from '@/lib/storefront/catalogue'
import { getChatbotSettings } from '@/lib/chatbot/settings'

export const dynamic = 'force-dynamic'

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [prodRes, brandRes, chatbotRes] = await Promise.all([
    getPublishedStorefrontProducts(),
    getPublishedStorefrontBrands(),
    getChatbotSettings(),
  ])

  return (
    <Providers
      initialProducts={prodRes.products}
      initialBrands={brandRes.brands}
      catalogueSource={prodRes.source}
      initialChatbotSettings={chatbotRes.settings}
    >
      {children}
    </Providers>
  )
}
