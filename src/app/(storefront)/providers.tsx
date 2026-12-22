'use client'

import React from 'react'
import { CartProvider } from '@/context/CartContext.jsx'
import { StorefrontCatalogueProvider } from '@/context/StorefrontCatalogueContext.jsx'
import { SmoothScroll } from '@/components/motion/SmoothScroll'
import Header from '@/components/nav/Header.jsx'
import Footer from '@/components/footer/Footer.jsx'
import CartDrawer from '@/components/cart/CartDrawer.jsx'
import SearchModal from '@/components/search/SearchModal.jsx'
import QuickViewModal from '@/components/ui/QuickViewModal.jsx'
import { CookieConsentProvider } from '@/context/CookieConsentContext'
import { CookieConsentBanner } from '@/components/legal/CookieConsentBanner'
import { VisitorBehaviorProvider } from '@/context/VisitorBehaviorContext'
import TrailAssistantWidget from '@/components/chat/TrailAssistantWidget'
import { DEFAULT_CHATBOT_SETTINGS, type ChatbotSettings } from '@/lib/chatbot/schema'

export function Providers({
  children,
  initialProducts = [],
  initialBrands = [],
  catalogueSource = 'supabase',
  initialChatbotSettings = DEFAULT_CHATBOT_SETTINGS,
}: {
  children: React.ReactNode
  initialProducts?: unknown[]
  initialBrands?: unknown[]
  catalogueSource?: string
  initialChatbotSettings?: ChatbotSettings
}) {
  return (
    <StorefrontCatalogueProvider
      initialProducts={initialProducts}
      initialBrands={initialBrands}
      source={catalogueSource}
    >
      <CookieConsentProvider>
      <CartProvider>
      <VisitorBehaviorProvider proactiveNudgesEnabled={initialChatbotSettings.proactiveNudgesEnabled}>
      <SmoothScroll>
        <div className="relative flex flex-col min-h-screen overflow-x-clip bg-av-canvas text-av-ivory font-light">
          {/* Fixed Avorria abyss-to-canvas environment backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 -z-10"
            style={{
              background: 'radial-gradient(ellipse 80% 60% at 50% 0%, #0A1020 0%, #060A14 100%)',
            }}
          />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <SearchModal />
          <QuickViewModal />
          <CookieConsentBanner />
          <TrailAssistantWidget settings={initialChatbotSettings} />
        </div>
      </SmoothScroll>
      </VisitorBehaviorProvider>
    </CartProvider>
    </CookieConsentProvider>
    </StorefrontCatalogueProvider>
  )
}
