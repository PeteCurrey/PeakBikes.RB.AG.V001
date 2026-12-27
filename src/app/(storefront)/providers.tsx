'use client'

import React from 'react'
import { CartProvider } from '@/context/CartContext.jsx'
import { StorefrontCatalogueProvider } from '@/context/StorefrontCatalogueContext.jsx'
import Header from '@/components/nav/Header.jsx'
import Footer from '@/components/footer/Footer.jsx'
import CartDrawer from '@/components/cart/CartDrawer.jsx'
import SearchModal from '@/components/search/SearchModal.jsx'
import QuickViewModal from '@/components/ui/QuickViewModal.jsx'
import { CookieConsentProvider } from '@/context/CookieConsentContext'
import { Analytics } from '@/components/analytics/Analytics'
import { CookieConsentBanner } from '@/components/legal/CookieConsentBanner'
import { VisitorBehaviorProvider } from '@/context/VisitorBehaviorContext'
import TrailAssistantWidget from '@/components/chat/TrailAssistantWidget'
import { DEFAULT_CHATBOT_SETTINGS } from '@/lib/chatbot/defaults'
import type { ChatbotSettings } from '@/lib/chatbot/schema'

export function Providers({
  children,
  brands = [],
  delivery = null,
  initialChatbotSettings = DEFAULT_CHATBOT_SETTINGS,
  assistantIsAi = false,
}: {
  children: React.ReactNode
  brands?: unknown[]
  delivery?: { priceGbp: number; freeFromGbp: number | null } | null
  initialChatbotSettings?: ChatbotSettings
  assistantIsAi?: boolean
}) {
  return (
    <StorefrontCatalogueProvider brands={brands} delivery={delivery}>
      <CookieConsentProvider>
      <CartProvider>
      <VisitorBehaviorProvider proactiveNudgesEnabled={initialChatbotSettings.proactiveNudgesEnabled}>
        <div className="relative flex flex-col min-h-screen overflow-x-clip bg-page text-ink font-normal">
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <SearchModal />
          <QuickViewModal />
          <CookieConsentBanner />
          <Analytics />
          <TrailAssistantWidget settings={initialChatbotSettings} ai={assistantIsAi} />
        </div>
      </VisitorBehaviorProvider>
    </CartProvider>
    </CookieConsentProvider>
    </StorefrontCatalogueProvider>
  )
}
