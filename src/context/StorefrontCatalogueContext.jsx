"use client"

import React, { createContext, useContext } from 'react'

const StorefrontCatalogueContext = createContext({
  products: [],
  brands: [],
  source: 'supabase',
})

export function StorefrontCatalogueProvider({
  children,
  initialProducts,
  initialBrands,
  source = 'supabase',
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
