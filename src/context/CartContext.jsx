"use client"

import React, { createContext, useContext, useState, useEffect, useSyncExternalStore } from 'react'
import { trackBrandConversionEvent } from '@/lib/analytics/brand-events'
import { getVariantStock, resolveProductVariant } from '@/lib/storefront/cart-utils'

const CartContext = createContext(null)
const NOTHING_SAVED = []
const subscribeToNothing = () => () => {}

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
    productId: item.productId ?? item.product.id,
    variantId: resolved.variantId,
    sku: resolved.sku,
    variantTitle: resolved.variantTitle ?? item.size ?? 'Standard',
    size: item.size || resolved.variantTitle || 'Standard',
    price: resolved.displayPrice,
  }
}

export function CartProvider({ children }) {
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

  // Persist cart to localStorage
  useEffect(() => {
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
  const addToCart = (product, quantity = 1, size = null, explicitVariant = null) => {
    if (!product || !product.id) return false
    const resolved = resolveProductVariant(product, size, explicitVariant)
    if (!resolved.variantId) return false
    const stock = getVariantStock(product, resolved.variantId)
    const inBasket = cartItems.find((i) => i.variantId === resolved.variantId)?.quantity ?? 0
    if (inBasket >= stock) {
      setIsCartOpen(true)
      return false
    }
    const displaySize = resolved.variantTitle || size || 'Standard'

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
  const freeShippingThreshold = 50
  const freeShippingUnlocked = cartSubtotal >= freeShippingThreshold
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - cartSubtotal)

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
