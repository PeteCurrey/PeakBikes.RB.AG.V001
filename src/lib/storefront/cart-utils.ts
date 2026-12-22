export interface ProductVariantLike {
  id: string
  sku: string
  title: string
  price: number
  compareAt?: number | null
  stockCount?: number
  optionValues?: Record<string, string>
}

export interface ProductLike {
  id: string | number
  slug?: string
  name?: string
  price: number
  variants?: ProductVariantLike[]
  variantId?: string
}

export interface ResolvedCartVariant {
  variantId: string | null
  sku: string | null
  variantTitle: string | null
  displayPrice: number
}

/**
 * Resolves the authoritative database variant for a storefront product and selected size/option.
 * Price returned here is strictly for client display; `/api/checkout` always re-validates from DB.
 */
export function resolveProductVariant(
  product: ProductLike | null | undefined,
  selectedSizeOrOption?: string | null,
  explicitVariant?: Partial<ProductVariantLike> | null
): ResolvedCartVariant {
  if (!product) {
    return { variantId: null, sku: null, variantTitle: null, displayPrice: 0 }
  }

  const variants = Array.isArray(product.variants) ? product.variants : []

  if (explicitVariant?.id) {
    const matched = variants.find((v) => v.id === explicitVariant.id)
    return {
      variantId: explicitVariant.id,
      sku: matched?.sku ?? explicitVariant.sku ?? null,
      variantTitle: matched?.title ?? explicitVariant.title ?? selectedSizeOrOption ?? null,
      displayPrice: Number(matched?.price ?? explicitVariant.price ?? product.price ?? 0),
    }
  }

  const target = String(selectedSizeOrOption ?? '').trim().toLowerCase()

  if (variants.length > 0) {
    let matched: ProductVariantLike | undefined

    if (target) {
      matched = variants.find((v) => {
        const titleMatch = String(v.title ?? '').trim().toLowerCase() === target
        const optionMatch = Object.values(v.optionValues ?? {}).some(
          (val) => String(val ?? '').trim().toLowerCase() === target
        )
        return titleMatch || optionMatch
      })
    }

    if (!matched) {
      matched = variants.find((v) => Number(v.stockCount ?? 0) > 0) ?? variants[0]
    }

    return {
      variantId: matched.id,
      sku: matched.sku ?? null,
      variantTitle: matched.title ?? (selectedSizeOrOption || null),
      displayPrice: Number(matched.price ?? product.price ?? 0),
    }
  }

  return {
    variantId: product.variantId ?? null,
    sku: null,
    variantTitle: selectedSizeOrOption ?? null,
    displayPrice: Number(product.price ?? 0),
  }
}
