import type { ProductLike, ProductVariantLike } from './cart-utils'

export interface OptionGroup {
  key: string
  label: string
  values: string[]
}

export type OptionSelection = Record<string, string>

const SINGLE = 'option'
const same = (a?: string, b?: string) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase()
const inStock = (v: ProductVariantLike) => Number(v.stockCount ?? 0) > 0

function optionsOf(v: ProductVariantLike, useTitles: boolean): OptionSelection {
  return useTitles ? { [SINGLE]: v.title } : (v.optionValues ?? {})
}

/** True when the variants cannot be told apart by their option values, so titles are used instead. */
function needsTitles(variants: ProductVariantLike[]): boolean {
  const seen = new Set(
    variants.map((v) => {
      const entries = Object.entries(v.optionValues ?? {}).filter(([, value]) => String(value ?? '').trim())
      return entries.length ? JSON.stringify(entries.sort()) : ''
    })
  )
  return seen.has('') || seen.size !== variants.length
}

/** Size, colour and other choices, built only from the product's real variants. */
export function getOptionGroups(product: ProductLike | null | undefined): OptionGroup[] {
  const variants = product?.variants ?? []
  if (variants.length < 2) return []
  const useTitles = needsTitles(variants)
  const groups = new Map<string, OptionGroup>()
  for (const variant of variants) {
    for (const [key, value] of Object.entries(optionsOf(variant, useTitles))) {
      if (!String(value ?? '').trim()) continue
      const group = groups.get(key) ?? {
        key,
        label: key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' '),
        values: [],
      }
      if (!group.values.some((v) => same(v, value))) group.values.push(value)
      groups.set(key, group)
    }
  }
  return [...groups.values()]
}

/** The variant the customer has fully chosen, or null while a choice is missing. */
export function findSelectedVariant(
  product: ProductLike | null | undefined,
  selection: OptionSelection
): ProductVariantLike | null {
  const variants = product?.variants ?? []
  if (variants.length === 1) return variants[0]
  const groups = getOptionGroups(product)
  if (!groups.length || groups.some((g) => !selection[g.key])) return null
  const useTitles = needsTitles(variants)
  return (
    variants.find((v) => groups.every((g) => same(optionsOf(v, useTitles)[g.key], selection[g.key]))) ?? null
  )
}

/** Whether a value can be bought, given the choices made in the groups before it. */
export function isOptionAvailable(
  product: ProductLike,
  selection: OptionSelection,
  groupIndex: number,
  value: string
): boolean {
  const variants = product.variants ?? []
  const groups = getOptionGroups(product)
  const useTitles = needsTitles(variants)
  return variants.some((v) => {
    const options = optionsOf(v, useTitles)
    return (
      inStock(v) &&
      same(options[groups[groupIndex].key], value) &&
      groups.slice(0, groupIndex).every((g) => !selection[g.key] || same(options[g.key], selection[g.key]))
    )
  })
}

/** Applies a choice and clears any later choice it makes unavailable. */
export function chooseOption(
  product: ProductLike,
  selection: OptionSelection,
  groupIndex: number,
  value: string
): OptionSelection {
  const groups = getOptionGroups(product)
  const next = { ...selection, [groups[groupIndex].key]: value }
  groups.forEach((g, i) => {
    if (i > groupIndex && next[g.key] && !isOptionAvailable(product, next, i, next[g.key])) delete next[g.key]
  })
  return next
}
