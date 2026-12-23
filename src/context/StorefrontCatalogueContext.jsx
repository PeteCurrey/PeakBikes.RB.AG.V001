"use client"

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'

/** Small facts every page needs. Products are never kept here: each page asks for its own. */
const StorefrontCatalogueContext = createContext({ brands: [], delivery: null, viewed: null, setViewed: () => {} })

export function StorefrontCatalogueProvider({ children, brands = [], delivery = null }) {
  const [viewed, setViewed] = useState(null)
  const value = useMemo(() => ({ brands, delivery, viewed, setViewed }), [brands, delivery, viewed])
  return <StorefrontCatalogueContext.Provider value={value}>{children}</StorefrontCatalogueContext.Provider>
}

export const useStorefrontCatalogue = () => useContext(StorefrontCatalogueContext)

/** Tells the chat assistant which product page is open. */
export function useViewedProduct(product) {
  const { setViewed } = useStorefrontCatalogue()
  useEffect(() => {
    setViewed(product)
    return () => setViewed(null)
  }, [product, setViewed])
}
