export interface ExistingVariantRecord {
  id: string
  sku: string
  cost_price_gbp: number | null
  is_active: boolean
}

export interface IncomingVariantPayload {
  id?: string
  sku: string
  barcode_gtin?: string | null
  title: string
  option_values?: Record<string, string>
  price_gbp: number
  compare_at_gbp?: number | null
  cost_price_gbp?: number | null
  weight_grams?: number | null
  shipping_class?: string
  stock_count?: number
  is_active?: boolean
  sort_order?: number
}

export interface VariantSyncPlan {
  toUpdate: Array<{ id: string; row: Record<string, unknown> }>
  toInsert: Array<Record<string, unknown>>
  toDeactivateIds: string[]
}

/**
 * Computes an identity-preserving variant sync plan for PATCH /api/admin/products/[id].
 * Existing variants are matched by UUID first, then by SKU (case-insensitive) so routine
 * product edits never regenerate variant UUIDs or cascade-delete inventory_levels.
 */
export function planVariantSync(params: {
  productId: string
  existingVariants: ExistingVariantRecord[]
  incomingVariants: IncomingVariantPayload[]
  canWriteCost: boolean
}): VariantSyncPlan {
  const { productId, existingVariants, incomingVariants, canWriteCost } = params

  const byId = new Map(existingVariants.map((v) => [v.id, v]))
  const bySku = new Map(existingVariants.map((v) => [v.sku.trim().toLowerCase(), v]))
  const matchedExistingIds = new Set<string>()

  const toUpdate: VariantSyncPlan['toUpdate'] = []
  const toInsert: VariantSyncPlan['toInsert'] = []

  incomingVariants.forEach((v, idx) => {
    const skuKey = v.sku.trim().toLowerCase()
    const existing =
      (v.id ? byId.get(v.id) : undefined) ??
      (!v.id || !byId.has(v.id) ? bySku.get(skuKey) : undefined)

    const resolvedCost = canWriteCost
      ? (v.cost_price_gbp ?? null)
      : (existing?.cost_price_gbp ?? null)

    const baseRow = {
      product_id: productId,
      sku: v.sku.trim(),
      barcode_gtin: v.barcode_gtin ?? null,
      title: v.title,
      option_values: v.option_values ?? {},
      price_gbp: v.price_gbp,
      compare_at_gbp: v.compare_at_gbp ?? null,
      cost_price_gbp: resolvedCost,
      weight_grams: v.weight_grams ?? null,
      shipping_class: v.shipping_class ?? 'standard',
      stock_count: v.stock_count ?? 0,
      is_active: v.is_active ?? true,
      sort_order: v.sort_order ?? idx,
    }

    if (existing) {
      matchedExistingIds.add(existing.id)
      toUpdate.push({ id: existing.id, row: baseRow })
    } else {
      toInsert.push(baseRow)
    }
  })

  const toDeactivateIds = existingVariants
    .filter((ev) => !matchedExistingIds.has(ev.id) && ev.is_active !== false)
    .map((ev) => ev.id)

  return { toUpdate, toInsert, toDeactivateIds }
}
