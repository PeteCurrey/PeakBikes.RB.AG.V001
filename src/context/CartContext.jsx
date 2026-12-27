"use client"

import { track } from '@/lib/analytics'
import React, { createContext, useCallback, useContext, useRef, useState, useEffect, useSyncExternalStore } from 'react'
import { trackBrandConversionEvent } from '@/lib/analytics/brand-events'
import { getVariantStock, resolveProductVariant } from '@/lib/storefront/cart-utils'
import { fittingJobs } from '@/lib/services/fitting'
import { useStorefrontCatalogue } from './StorefrontCatalogueContext.jsx'

const CartContext = createContext(null)
const NOTHING_SAVED = []
const subscribeToNothing = () => () => {}

/** The basket keeps only what it shows, not the whole product page. */
function slim(product) {
  const { id, slug, name, brand, category, price, image, productType, subcategory } = product
  return {
    id, slug, name, brand, category, price, image, productType, subcategory,
    variants: (product.variants ?? []).map(({ id, sku, title, price, stockCount, ownStock, supplierStock, supply, leadTimeDays, shippingClass, optionValues }) =>
      ({ id, sku, title, price, stockCount, ownStock, supplierStock, supply, leadTimeDays, shippingClass, optionValues })),
  }
}

function normalizeCartItem(item) {
  if (!item?.product) return null
  const resolved = resolveProductVariant(item.product, item.size, {
    id: item.variantId,
    sku: item.sku,
    title: item.variantTitle,
    price: item.price,
  })
  if (!resolved.variantId) return null
  return {
    ...item,
    product: slim(item.product),
    productId: item.productId ?? item.product.id,
    variantId: resolved.variantId,
    sku: resolved.sku,
    variantTitle: resolved.variantTitle ?? item.size ?? 'Standard',
    size: item.size || resolved.variantTitle || 'Standard',
    price: resolved.displayPrice,
  }
}

export function CartProvider({ children }) {
  const { delivery } = useStorefrontCatalogue()
  // The server cannot see what this browser has saved, so the first render must
  // show an empty basket and wishlist or the two versions of the page disagree.
  const hydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false)

  // Initialize cart from localStorage if available
  const [savedItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('pb_cart')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          return parsed.map(normalizeCartItem).filter(Boolean)
        }
      }
    } catch (e) {
      // ignore
    }
    return []
  })

  const [savedWishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('pb_wishlist')
      const parsed = saved ? JSON.parse(saved) : []
      if (Array.isArray(parsed)) return parsed
    } catch (e) {
      // ignore
    }
    return []
  })

  const cartItems = hydrated ? savedItems : NOTHING_SAVED
  const wishlist = hydrated ? savedWishlist : NOTHING_SAVED

  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [quickViewProduct, setQuickViewProduct] = useState(null)

  const itemsRef = useRef(savedItems)
  // Persist cart to localStorage
  useEffect(() => {
    itemsRef.current = savedItems
    try {
      localStorage.setItem('pb_cart', JSON.stringify(savedItems))
    } catch (e) {}
  }, [savedItems])

  // Persist wishlist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pb_wishlist', JSON.stringify(savedWishlist))
    } catch (e) {}
  }, [savedWishlist])

  const openCart = () => setIsCartOpen(true)
  const closeCart = () => setIsCartOpen(false)

  const openSearch = (query = '') => {
    setSearchQuery(typeof query === 'string' ? query : '')
    setIsSearchOpen(true)
  }
  const closeSearch = () => setIsSearchOpen(false)

  const openQuickView = (product) => setQuickViewProduct(product)
  const closeQuickView = () => setQuickViewProduct(null)

  /** Returns true when the item was added. Never adds a size the customer did not choose. */
  const addToCart = (fullProduct, quantity = 1, size = null, explicitVariant = null, fitting = null) => {
    if (!fullProduct || !fullProduct.id) return false
    const product = slim(fullProduct)
    const resolved = resolveProductVariant(product, size, explicitVariant)
    if (!resolved.variantId) return false
    const stock = getVariantStock(product, resolved.variantId)
    const inBasket = cartItems.find((i) => i.variantId === resolved.variantId)?.quantity ?? 0
    if (inBasket >= stock) {
      setIsCartOpen(true)
      return false
    }
    const displaySize = resolved.variantTitle || size || 'Standard'
    const price = product.variants?.find((v) => v.id === resolved.variantId)?.price ?? product.price
    const added = Math.min(quantity, stock - inBasket)
    track('add_to_cart', { value: price * added, items: [{ item_id: resolved.sku || product.slug, item_name: product.name, item_brand: product.brand, price, quantity: added }] })

    setCartItems(prev => {
      const existingIndex = prev.findIndex(item =>
        resolved.variantId && item.variantId
          ? item.variantId === resolved.variantId
          : item.product.id === product.id && item.size === displaySize
      )
      if (existingIndex > -1) {
        const updated = [...prev]
        updated[existingIndex] = {
          ...updated[existingIndex],
          product,
          quantity: Math.min(stock, updated[existingIndex].quantity + quantity),
          variantId: resolved.variantId ?? updated[existingIndex].variantId,
          sku: resolved.sku ?? updated[existingIndex].sku,
          price: resolved.displayPrice,
          offer: fitting?.offer ?? updated[existingIndex].offer,
          fit: fitting ? fitting.fit : updated[existingIndex].fit,
        }
        return updated
      } else {
        return [
          ...prev,
          {
            product,
            productId: product.id,
            variantId: resolved.variantId,
            sku: resolved.sku,
            variantTitle: displaySize,
            size: displaySize,
            price: resolved.displayPrice,
            quantity: Math.min(stock, quantity),
            offer: fitting?.offer ?? null,
            fit: Boolean(fitting?.fit),
          },
        ]
      }
    })
    trackBrandConversionEvent('brand_to_cart', {
      productSlug: product?.slug || String(product?.id || ''),
      quantity,
    })
    setIsCartOpen(true)
    return true
  }

  const clearCart = () => setCartItems([])

  const setFitting = (variantId, fit) =>
    setCartItems((prev) => prev.map((item) => (item.variantId === variantId ? { ...item, fit: fit && Boolean(item.offer) } : item)))

  /** Brings saved prices and stock up to date. Anything no longer sold shows as unavailable. */
  const refreshBasket = useCallback(async () => {
    const ids = [...new Set(itemsRef.current.map((item) => item.product.id))]
    if (ids.length === 0) return
    const res = await fetch(`/api/catalogue?ids=${ids.join(',')}`).catch(() => null)
    if (!res?.ok) return
    const { products } = await res.json()
    setCartItems((prev) => prev.map((item) => {
      if (!ids.includes(item.product.id)) return item
      const product = products.find((p) => p.id === item.product.id)
      const variant = product?.variants.find((v) => v.id === item.variantId)
      if (!variant) return { ...item, gone: true }
      return { ...item, product: slim(product), price: variant.price, gone: false }
    }))
  }, [])

  const removeFromCart = (productId, size, variantId = null) => {
    setCartItems(prev =>
      prev.filter(item =>
        variantId && item.variantId
          ? item.variantId !== variantId
          : !(item.product.id === productId && item.size === size)
      )
    )
  }

  const updateQuantity = (productId, size, delta, variantId = null) => {
    setCartItems(prev => {
      return prev.map(item => {
        const isMatch =
          variantId && item.variantId
            ? item.variantId === variantId
            : item.product.id === productId && item.size === size
        if (isMatch) {
          const newQty = delta > 0
            ? Math.min(item.quantity + delta, Math.max(item.quantity, getVariantStock(item.product, item.variantId)))
            : item.quantity + delta
          return newQty > 0 ? { ...item, quantity: newQty } : null
        }
        return item
      }).filter(Boolean)
    })
  }

  const toggleWishlist = (productId) => {
    setWishlist(prev => {
      if (prev.includes(productId)) {
        return prev.filter(id => id !== productId)
      } else {
        return [...prev, productId]
      }
    })
  }

  const isWishlisted = (productId) => wishlist.includes(productId)

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0)
  const cartSubtotal = cartItems.reduce(
    (acc, item) => acc + Number(item.price ?? item.product.price ?? 0) * item.quantity,
    0
  )
  const fittings = fittingJobs(cartItems.filter((item) => item.fit && item.offer).map((item) => ({ offer: item.offer, qty: item.quantity })))
  const fittingSubtotal = fittings.reduce((sum, job) => sum + job.priceGbp, 0)
  // Only small parcels have one price for everyone. Anything else is priced from the postcode at checkout.
  const smallParcel = cartItems.every((item) => (item.product.variants?.find((v) => v.id === item.variantId)?.shippingClass ?? 'standard') === 'standard')
  const freeFrom = smallParcel ? delivery?.freeFromGbp ?? null : null
  const freeShippingUnlocked = freeFrom !== null && cartSubtotal >= freeFrom
  const amountToFreeShipping = freeFrom === null ? null : Math.round(Math.max(0, freeFrom - cartSubtotal) * 100) / 100

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        cartSubtotal,
        isCartOpen,
        openCart,
        closeCart,
        addToCart,
        removeFromCart,
        clearCart,
        updateQuantity,
        isSearchOpen,
        searchQuery,
        openSearch,
        closeSearch,
        quickViewProduct,
        openQuickView,
        closeQuickView,
        wishlist,
        toggleWishlist,
        isWishlisted,
        setFitting,
        refreshBasket,
        fittings,
        fittingSubtotal,
        deliveryPrice: !smallParcel || !delivery ? null : freeShippingUnlocked ? 0 : delivery.priceGbp,
        freeShippingUnlocked,
        amountToFreeShipping,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
