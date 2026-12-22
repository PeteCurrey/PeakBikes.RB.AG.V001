'use client'

import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { useStorefrontCatalogue } from './StorefrontCatalogueContext.jsx'
import { useCart } from './CartContext.jsx'
import { useCookieConsent } from './CookieConsentContext'

export interface ViewedProductSummary {
  id: string | number
  slug: string
  name: string
  brand: string
  category: string
  price: number
  rrp?: number | null
  image: string
  travel?: string
  wheelSize?: string
  frameMaterial?: string
  inStock?: boolean
  viewedAt?: number
}

export interface PageVisit {
  path: string
  label: string
  pageType: string
  enteredAt: number
  durationSec: number
  maxScrollPct: number
}

export interface PageContextInfo {
  path: string
  pageType: 'home' | 'pdp' | 'plp' | 'brands' | 'info' | 'checkout' | 'account' | 'other'
  pageLabel: string
  currentProduct: ViewedProductSummary | null
  currentCategory: string | null
  currentBrand: string | null
  infoTopic: string | null
}

export interface ProactiveNudge {
  id: string
  message: string
  starterPrompt: string
  quickReplies: string[]
}

export interface BehaviorSnapshot {
  consentGranted: boolean
  pageContext: PageContextInfo
  timeOnPageSec: number
  maxScrollPct: number
  totalPagesVisited: number
  recentPages: PageVisit[]
  viewedProducts: ViewedProductSummary[]
  cartCount: number
  cartSubtotal: number
  amountToFreeShipping: number
  freeShippingUnlocked: boolean
  cartItemsSummary: { name: string; price: number; quantity: number; size?: string }[]
  signals: string[]
}

interface VisitorBehaviorContextValue {
  pageContext: PageContextInfo
  timeOnPageSec: number
  maxScrollPct: number
  recentPages: PageVisit[]
  viewedProducts: ViewedProductSummary[]
  signals: string[]
  proactiveNudge: ProactiveNudge | null
  dismissNudge: (id: string) => void
  markChatEngaged: () => void
  getSnapshot: () => BehaviorSnapshot
}

const STORAGE_KEY = 'pb_visitor_trail_v1'
const DISMISSED_KEY = 'pb_chat_dismissed_nudges_v1'

const CATEGORY_LABELS: Record<string, string> = {
  bikes: 'Mountain Bikes',
  'full-suspension': 'Full Suspension Bikes',
  hardtail: 'Hardtail MTBs',
  electric: 'Electric MTBs (e-MTB)',
  downhill: 'Downhill & Gravity Bikes',
  'dirt-jump': 'Dirt Jump & 4X',
  kids: 'Youth & Kids MTBs',
  components: 'MTB Components',
  forks: 'Suspension Forks',
  shocks: 'Rear Shocks',
  groupsets: 'Drivetrains & Groupsets',
  brakes: 'Hydraulic Disc Brakes',
  wheels: 'MTB Wheels & Wheelsets',
  tyres: 'Tyres & Tubeless',
  cockpit: 'Cockpit & Droppers',
  pedals: 'Flat & Clip Pedals',
  helmets: 'Helmets & Protection',
  'full-face': 'Full Face Helmets',
  trail: 'Trail & Enduro Helmets',
  clothing: 'Trail Clothing',
  jackets: 'Waterproof Jackets',
  shorts: 'MTB Shorts & Pants',
  jerseys: 'Riding Jerseys',
  shoes: 'MTB Shoes',
  gloves: 'MTB Gloves',
  accessories: 'MTB Accessories',
  lights: 'Night Lights',
  tubeless: 'Tubeless & Repair Kits',
}

const INFO_LABELS: Record<string, string> = {
  finance: '0% APR Finance',
  'cycle-to-work': 'Cycle to Work Scheme',
  advice: 'Sizing & Geometry Guide',
  delivery: 'UK Delivery & Dispatch',
  returns: 'Returns & Warranty',
  contact: 'Contact & Workshop',
  about: 'About Peak Bikes',
  sale: 'Clearance & Sale',
}

const VisitorBehaviorContext = createContext<VisitorBehaviorContextValue | null>(null)

function formatSlugLabel(slug: string): string {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function readSessionTrail(): {
  recentPages: PageVisit[]
  viewedProducts: ViewedProductSummary[]
  hasEngagedChat: boolean
} {
  if (typeof window === 'undefined') {
    return { recentPages: [], viewedProducts: [], hasEngagedChat: false }
  }
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      return {
        recentPages: Array.isArray(parsed.recentPages) ? parsed.recentPages : [],
        viewedProducts: Array.isArray(parsed.viewedProducts) ? parsed.viewedProducts : [],
        hasEngagedChat: Boolean(parsed.hasEngagedChat),
      }
    }
  } catch {
    // ignore
  }
  return { recentPages: [], viewedProducts: [], hasEngagedChat: false }
}

function readDismissedNudges(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const dismissed = sessionStorage.getItem(DISMISSED_KEY)
    if (dismissed) {
      const parsed = JSON.parse(dismissed)
      return Array.isArray(parsed) ? parsed : []
    }
  } catch {
    // ignore
  }
  return []
}

export function VisitorBehaviorProvider({
  children,
  proactiveNudgesEnabled = true,
}: {
  children: React.ReactNode
  proactiveNudgesEnabled?: boolean
}) {
  const pathname = usePathname() || '/'
  const { consent } = useCookieConsent()
  const trackingAllowed = consent.aiPersonalisation
  const { products, brands } = useStorefrontCatalogue() as {
    products: any[]
    brands: any[]
  }
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    amountToFreeShipping,
    freeShippingUnlocked,
    quickViewProduct,
    isCartOpen,
  } = useCart() as {
    cartItems: any[]
    cartCount: number
    cartSubtotal: number
    amountToFreeShipping: number
    freeShippingUnlocked: boolean
    quickViewProduct: any
    isCartOpen: boolean
  }

  const [recentPages, setRecentPages] = useState<PageVisit[]>(() =>
    trackingAllowed ? readSessionTrail().recentPages : []
  )
  const [viewedProducts, setViewedProducts] = useState<ViewedProductSummary[]>(() =>
    trackingAllowed ? readSessionTrail().viewedProducts : []
  )
  const [hasEngagedChat, setHasEngagedChat] = useState<boolean>(false)
  const [dismissedIds, setDismissedIds] = useState<string[]>(() =>
    trackingAllowed ? readDismissedNudges() : []
  )
  const [productViewCounts, setProductViewCounts] = useState<Record<string, number>>({})

  const [timeOnPageSec, setTimeOnPageSec] = useState(0)
  const [maxScrollPct, setMaxScrollPct] = useState(0)
  const [scrollReversals, setScrollReversals] = useState(0)

  const pageEnteredAtRef = useRef<number>(0)
  const lastScrollYRef = useRef<number>(0)
  const lastScrollDirRef = useRef<'up' | 'down' | null>(null)

  // Resolve structured context for the current page (and QuickView modal if open)
  const pageContext = useMemo<PageContextInfo>(() => {
    const segments = pathname.split('/').filter(Boolean)
    let pageType: PageContextInfo['pageType'] = 'other'
    let pageLabel = 'Peak Bikes'
    let currentProduct: ViewedProductSummary | null = null
    let currentCategory: string | null = null
    let currentBrand: string | null = null
    let infoTopic: string | null = null

    if (pathname === '/') {
      pageType = 'home'
      pageLabel = 'Home'
    } else if (segments[0] === 'products' && segments[1]) {
      pageType = 'pdp'
      const matched = products.find((p) => p.slug === segments[1])
      if (matched) {
        currentProduct = {
          id: matched.id,
          slug: matched.slug,
          name: matched.name,
          brand: matched.brand,
          category: matched.category,
          price: matched.price,
          rrp: matched.rrp,
          image: matched.image,
          travel: matched.travel,
          wheelSize: matched.wheelSize,
          frameMaterial: matched.frameMaterial,
          inStock: matched.inStock,
        }
        pageLabel = matched.name
        currentCategory = matched.category
      } else {
        pageLabel = formatSlugLabel(segments[1])
      }
    } else if (['bikes', 'components', 'helmets', 'clothing', 'accessories'].includes(segments[0])) {
      pageType = 'plp'
      const key = segments[1] || segments[0]
      pageLabel = CATEGORY_LABELS[key] || formatSlugLabel(key)
      currentCategory = pageLabel
    } else if (segments[0] === 'brands') {
      pageType = 'brands'
      if (segments[1]) {
        const matchedBrand = brands.find((b) => b.slug === segments[1])
        currentBrand = matchedBrand?.name || formatSlugLabel(segments[1])
        pageLabel = `${currentBrand} Gear`
      } else {
        pageLabel = 'Top MTB Brands'
      }
    } else if (segments[0] === 'info' && segments[1]) {
      pageType = 'info'
      infoTopic = segments[1]
      pageLabel = INFO_LABELS[segments[1]] || formatSlugLabel(segments[1])
    } else if (segments[0] === 'checkout') {
      pageType = 'checkout'
      pageLabel = 'Checkout'
    } else if (segments[0] === 'account') {
      pageType = 'account'
      pageLabel = 'My Account'
    }

    // If QuickView modal is open on a PLP/Home, surface that product as active context
    if (quickViewProduct && !currentProduct) {
      currentProduct = {
        id: quickViewProduct.id,
        slug: quickViewProduct.slug,
        name: quickViewProduct.name,
        brand: quickViewProduct.brand,
        category: quickViewProduct.category,
        price: quickViewProduct.price,
        rrp: quickViewProduct.rrp,
        image: quickViewProduct.image,
        travel: quickViewProduct.travel,
        wheelSize: quickViewProduct.wheelSize,
        frameMaterial: quickViewProduct.frameMaterial,
        inStock: quickViewProduct.inStock,
      }
    }

    return {
      path: pathname,
      pageType,
      pageLabel,
      currentProduct,
      currentCategory,
      currentBrand,
      infoTopic,
    }
  }, [pathname, products, brands, quickViewProduct])

  // Track page navigation & reset per-page counters asynchronously (only when consented)
  useEffect(() => {
    const now = Date.now()
    pageEnteredAtRef.current = now
    lastScrollYRef.current = window.scrollY
    lastScrollDirRef.current = null

    const timer = window.setTimeout(() => {
      setTimeOnPageSec(0)
      setMaxScrollPct(0)
      setScrollReversals(0)
      if (!trackingAllowed) {
        setRecentPages([])
        setViewedProducts([])
        setProductViewCounts({})
        return
      }
      setRecentPages((prev) => {
        const updated = prev.filter((p) => p.path !== pageContext.path)
        return [
          ...updated,
          {
            path: pageContext.path,
            label: pageContext.pageLabel,
            pageType: pageContext.pageType,
            enteredAt: now,
            durationSec: 0,
            maxScrollPct: 0,
          },
        ].slice(-12)
      })
    }, 0)

    return () => window.clearTimeout(timer)
  }, [pageContext.path, pageContext.pageLabel, pageContext.pageType, trackingAllowed])

  // Record viewed product & hesitation count whenever on a PDP or QuickView (only when consented)
  useEffect(() => {
    if (!trackingAllowed) return
    const prod = pageContext.currentProduct
    if (!prod) return
    const timer = window.setTimeout(() => {
      setProductViewCounts((prev) => ({
        ...prev,
        [prod.slug]: (prev[prod.slug] || 0) + 1,
      }))
      setViewedProducts((prev) => {
        const filtered = prev.filter((p) => p.slug !== prod.slug)
        return [...filtered, { ...prod, viewedAt: Date.now() }].slice(-8)
      })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [pageContext.currentProduct, trackingAllowed])

  // Persist trail to sessionStorage only when consented
  useEffect(() => {
    if (!trackingAllowed) return
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ recentPages, viewedProducts, hasEngagedChat })
      )
    } catch {
      // ignore
    }
  }, [recentPages, viewedProducts, hasEngagedChat, trackingAllowed])

  // Live time-on-page ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!pageEnteredAtRef.current) pageEnteredAtRef.current = Date.now()
      const elapsed = Math.floor((Date.now() - pageEnteredAtRef.current) / 1000)
      setTimeOnPageSec(elapsed)
      setRecentPages((prev) => {
        if (prev.length === 0) return prev
        const last = prev[prev.length - 1]
        if (last.path !== pageContext.path) return prev
        const copy = [...prev]
        copy[copy.length - 1] = { ...last, durationSec: elapsed }
        return copy
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [pageContext.path])

  // Scroll depth & direction-reversal movement tracker
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = docHeight > 0 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 100

      setMaxScrollPct((prev) => {
        const nextMax = Math.max(prev, pct)
        setRecentPages((pages) => {
          if (pages.length === 0) return pages
          const last = pages[pages.length - 1]
          if (last.path !== pageContext.path || last.maxScrollPct >= nextMax) return pages
          const copy = [...pages]
          copy[copy.length - 1] = { ...last, maxScrollPct: nextMax }
          return copy
        })
        return nextMax
      })

      const delta = scrollTop - lastScrollYRef.current
      if (Math.abs(delta) > 80) {
        const dir = delta > 0 ? 'down' : 'up'
        if (lastScrollDirRef.current && lastScrollDirRef.current !== dir) {
          setScrollReversals((r) => r + 1)
        }
        lastScrollDirRef.current = dir
        lastScrollYRef.current = scrollTop
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [pageContext.path])

  // Derive high-level behavioral signals from movements (empty if consent not granted)
  const signals = useMemo(() => {
    if (!trackingAllowed) return []
    const list: string[] = []
    if (viewedProducts.length >= 2) list.push('comparing_products')
    if (pageContext.currentProduct && (productViewCounts[pageContext.currentProduct.slug] || 0) >= 2) {
      list.push('product_hesitation')
    }
    if (timeOnPageSec >= 18 && pageContext.pageType === 'pdp') list.push('deep_product_research')
    if (scrollReversals >= 3) list.push('scanning_details')
    if (maxScrollPct >= 65) list.push('deep_scroll')
    if (cartCount > 0 && pageContext.pageType !== 'checkout' && pageContext.pageType !== 'pdp') {
      list.push('abandoned_basket_session')
    }
    if (cartCount > 0 && !freeShippingUnlocked && amountToFreeShipping <= 20) {
      list.push('near_free_shipping')
    }
    if (cartCount > 0 && cartSubtotal >= 1000) list.push('high_value_basket')
    if (pageContext.infoTopic === 'finance' || pageContext.infoTopic === 'cycle-to-work') {
      list.push('evaluating_payment_options')
    }
    if (pageContext.infoTopic === 'advice') list.push('sizing_research')
    if (recentPages.length >= 4) list.push('multi_page_explorer')
    return list
  }, [
    trackingAllowed,
    viewedProducts.length,
    pageContext.currentProduct,
    productViewCounts,
    timeOnPageSec,
    pageContext.pageType,
    pageContext.infoTopic,
    scrollReversals,
    maxScrollPct,
    cartCount,
    freeShippingUnlocked,
    amountToFreeShipping,
    cartSubtotal,
    recentPages.length,
  ])

  // Derive proactive nudge cleanly from current page + movements (only when consented)
  const proactiveNudge = useMemo<ProactiveNudge | null>(() => {
    if (!trackingAllowed || !proactiveNudgesEnabled || hasEngagedChat || isCartOpen) return null

    if (pageContext.pageType === 'pdp' && pageContext.currentProduct) {
      const p = pageContext.currentProduct
      const id = `pdp_${p.slug}`
      if (!dismissedIds.includes(id) && (timeOnPageSec >= 14 || maxScrollPct >= 45)) {
        const isBike = /suspension|hardtail|electric|enduro|downhill|bike/i.test(p.category || '')
        return isBike
          ? {
              id,
              message: `Checking out the ${p.name}? I can help you nail the frame size or compare it with similar rigs.`,
              starterPrompt: `Tell me about sizing and setup for the ${p.name}`,
              quickReplies: ['What size do I need?', 'Compare similar bikes', '0% finance options'],
            }
          : {
              id,
              message: `Need a hand checking compatibility or sizing on the ${p.name}?`,
              starterPrompt: `Will the ${p.name} fit my setup?`,
              quickReplies: ['Check compatibility', 'Delivery & returns', 'Ask a mechanic'],
            }
      }
    } else if (pageContext.infoTopic === 'finance' && timeOnPageSec >= 10) {
      const id = 'info_finance'
      if (!dismissedIds.includes(id)) {
        return {
          id,
          message: 'Looking at 0% APR finance? Tell me which bike you have in mind and I’ll break down the monthly payments.',
          starterPrompt: 'How does 0% APR finance work on your bikes?',
          quickReplies: ['Calculate monthly cost', 'Check eligibility', 'Compare with Cycle to Work'],
        }
      }
    } else if (pageContext.infoTopic === 'cycle-to-work' && timeOnPageSec >= 10) {
      const id = 'info_c2w'
      if (!dismissedIds.includes(id)) {
        return {
          id,
          message: 'Exploring Cycle to Work? I can check which schemes we accept and how much tax you’ll save.',
          starterPrompt: 'Which Cycle to Work schemes do you accept?',
          quickReplies: ['Accepted schemes', 'Can I include gear?', 'How to redeem'],
        }
      }
    } else if (pageContext.infoTopic === 'advice' && timeOnPageSec >= 10) {
      const id = 'info_sizing'
      if (!dismissedIds.includes(id)) {
        return {
          id,
          message: 'Between frame sizes? Share your height and riding style and I’ll recommend the best fit.',
          starterPrompt: 'Help me pick the right frame size for my height',
          quickReplies: ["I'm 5'9\" (175cm)", 'Enduro vs Trail sizing', 'Book a bike fit'],
        }
      }
    } else if (pageContext.pageType === 'plp' && viewedProducts.length >= 2 && timeOnPageSec >= 12) {
      const id = `plp_compare_${pageContext.path}`
      if (!dismissedIds.includes(id)) {
        return {
          id,
          message: `Comparing a few ${pageContext.pageLabel.toLowerCase()}? Tell me what trails you ride and I’ll narrow down the top picks.`,
          starterPrompt: `Compare the bikes I’ve been looking at in ${pageContext.pageLabel}`,
          quickReplies: ['Compare what I viewed', 'Best value pick', 'Filter by my budget'],
        }
      }
    } else if (cartCount > 0 && !freeShippingUnlocked && amountToFreeShipping <= 20 && timeOnPageSec >= 8) {
      const id = 'cart_free_shipping'
      if (!dismissedIds.includes(id)) {
        return {
          id,
          message: `You’re only £${amountToFreeShipping} away from free UK delivery — want a quick trail essential recommendation?`,
          starterPrompt: `What can I add for around £${amountToFreeShipping} to get free delivery?`,
          quickReplies: ['Show trail essentials', 'Check delivery times', 'Open my basket'],
        }
      }
    } else if (pageContext.pageType === 'home' && recentPages.length >= 2 && timeOnPageSec >= 20) {
      const id = 'home_return_assist'
      if (!dismissedIds.includes(id)) {
        return {
          id,
          message: 'Welcome back to the trailhead — looking for a specific bike, component, or sizing advice?',
          starterPrompt: 'Help me find the right mountain bike',
          quickReplies: ['Recommend a bike', 'Best deals right now', 'Talk to a mechanic'],
        }
      }
    }

    return null
  }, [
    proactiveNudgesEnabled,
    hasEngagedChat,
    isCartOpen,
    pageContext,
    timeOnPageSec,
    maxScrollPct,
    viewedProducts.length,
    cartCount,
    freeShippingUnlocked,
    amountToFreeShipping,
    recentPages.length,
    dismissedIds,
  ])

  const dismissNudge = useCallback((id: string) => {
    setDismissedIds((prev) => {
      if (prev.includes(id)) return prev
      const next = [...prev, id]
      try {
        sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }, [])

  const markChatEngaged = useCallback(() => {
    setHasEngagedChat(true)
  }, [])

  const getSnapshot = useCallback((): BehaviorSnapshot => {
    return {
      consentGranted: trackingAllowed,
      pageContext,
      timeOnPageSec: trackingAllowed ? timeOnPageSec : 0,
      maxScrollPct: trackingAllowed ? maxScrollPct : 0,
      totalPagesVisited: trackingAllowed ? recentPages.length : 1,
      recentPages: trackingAllowed ? recentPages : [],
      viewedProducts: trackingAllowed ? viewedProducts : [],
      cartCount,
      cartSubtotal,
      amountToFreeShipping,
      freeShippingUnlocked,
      cartItemsSummary: cartItems.map((item) => ({
        name: item.product?.name || 'Item',
        price: item.product?.price || 0,
        quantity: item.quantity || 1,
        size: item.size,
      })),
      signals,
    }
  }, [
    trackingAllowed,
    pageContext,
    timeOnPageSec,
    maxScrollPct,
    recentPages,
    viewedProducts,
    cartCount,
    cartSubtotal,
    amountToFreeShipping,
    freeShippingUnlocked,
    cartItems,
    signals,
  ])

  return (
    <VisitorBehaviorContext.Provider
      value={{
        pageContext,
        timeOnPageSec,
        maxScrollPct,
        recentPages,
        viewedProducts,
        signals,
        proactiveNudge,
        dismissNudge,
        markChatEngaged,
        getSnapshot,
      }}
    >
      {children}
    </VisitorBehaviorContext.Provider>
  )
}

export function useVisitorBehavior() {
  const ctx = useContext(VisitorBehaviorContext)
  if (!ctx) {
    throw new Error('useVisitorBehavior must be used within a VisitorBehaviorProvider')
  }
  return ctx
}
