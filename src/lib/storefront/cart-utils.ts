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
}

export interface ResolvedCartVariant {
  variantId: string | null
  sku: string | null
  variantTitle: string | null
  displayPrice: number
}

const NO_MATCH: ResolvedCartVariant = { variantId: null, sku: null, variantTitle: null, displayPrice: 0 }

/**
 * Finds the exact variant a customer chose. When the choice is missing or does not exist it
 * returns no match, never a different size. `/api/checkout` always re-checks price and stock.
 */
export function resolveProductVariant(
  product: ProductLike | null | undefined,
  selectedSizeOrOption?: string | null,
  explicitVariant?: Partial<ProductVariantLike> | null
): ResolvedCartVariant {
  if (!product) return NO_MATCH
  const variants = Array.isArray(product.variants) ? product.variants : []
  const target = String(selectedSizeOrOption ?? '').trim().toLowerCase()

  let matched: ProductVariantLike | undefined
  if (explicitVariant?.id) {
    matched = variants.find((v) => v.id === explicitVariant.id)
  } else if (target) {
    const matches = variants.filter(
      (v) =>
        String(v.title ?? '').trim().toLowerCase() === target ||
        Object.values(v.optionValues ?? {}).some((val) => String(val ?? '').trim().toLowerCase() === target)
    )
    // "M" in two colours is not a complete choice
    matched = matches.length === 1 ? matches[0] : undefined
  } else if (variants.length === 1) {
    matched = variants[0]
  }
  if (!matched) return NO_MATCH

  return {
    variantId: matched.id,
    sku: matched.sku ?? null,
    variantTitle: matched.title ?? null,
    displayPrice: Number(matched.price ?? product.price ?? 0),
  }
}

/** Units of a variant that can be bought now. */
export function getVariantStock(product: ProductLike | null | undefined, variantId?: string | null): number {
  const variant = product?.variants?.find((v) => v.id === variantId)
  return Math.max(0, Number(variant?.stockCount ?? 0))
}
