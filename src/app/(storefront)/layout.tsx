import React from 'react'
import { Providers } from './providers'
import { getPublishedStorefrontBrands } from '@/lib/storefront/catalogue'
import { getChatbotSettings } from '@/lib/chatbot/settings'
import { standardDelivery } from '@/lib/checkout/delivery'
import { getDeliveryRules } from '@/lib/checkout/rules'

export const dynamic = 'force-dynamic'

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [brandRes, chatbotRes, rules] = await Promise.all([getPublishedStorefrontBrands(), getChatbotSettings(), getDeliveryRules()])

  return (
    <Providers brands={brandRes.brands} delivery={rules && standardDelivery(rules)} initialChatbotSettings={chatbotRes.settings}>
      {children}
    </Providers>
  )
}
