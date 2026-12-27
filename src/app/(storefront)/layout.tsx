import React from 'react'
import { Providers } from './providers'
import { isClaudeConfigured } from '@/lib/chatbot/claude'
import { standardDelivery } from '@/lib/checkout/delivery'
import { pageBrands, pageChatbot, pageDelivery } from '@/lib/storefront/page-data'

/** Pages are stored for a minute, and cleared at once when stock, prices or content change. */
export const revalidate = 60

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [brandRes, chatbotRes, rules] = await Promise.all([pageBrands(), pageChatbot(), pageDelivery()])

  const assistantIsAi = isClaudeConfigured() && chatbotRes.settings.aiProvider !== 'deterministic'

  return (
    <Providers assistantIsAi={assistantIsAi} brands={brandRes.brands} delivery={rules && standardDelivery(rules)} initialChatbotSettings={{ ...chatbotRes.settings, systemPrompt: '', approvedResearchDomains: [], escalationEmail: '' }}>
      {children}
    </Providers>
  )
}
