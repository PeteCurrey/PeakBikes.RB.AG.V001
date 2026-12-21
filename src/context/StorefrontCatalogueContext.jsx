"use client"

import React, { createContext, useContext } from 'react'

const StorefrontCatalogueContext = createContext({
  products: [],
  brands: [],
  source: 'static_fallback',
})

export function StorefrontCatalogueProvider({
  children,
  initialProducts,
  initialBrands,
  source = 'static_fallback',
}) {
  return (
    <StorefrontCatalogueContext.Provider
      value={{
        products: initialProducts || [],
        brands: initialBrands || [],
        source,
      }}
    >
      {children}
    </StorefrontCatalogueContext.Provider>
  )
}

export function useStorefrontCatalogue() {
  return useContext(StorefrontCatalogueContext)
}
