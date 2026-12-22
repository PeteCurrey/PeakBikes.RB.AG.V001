import type { StorefrontProduct } from '@/lib/storefront/catalogue'
import { evaluateComponentCompatibility, type ComponentCompatibilityResult } from './compatibility'

export type BuilderSlotKey =
  | 'base_bike'
  | 'forks'
  | 'shocks'
  | 'wheels'
  | 'tyres'
  | 'groupsets'
  | 'brakes'
  | 'cockpit'
  | 'pedals'
  | 'accessories'

export interface BuilderRequirements {
  discipline?: string
  terrain?: string
  budgetGbp?: number
  experience?: 'beginner' | 'intermediate' | 'advanced'
  frameSize?: 'S' | 'M' | 'L' | 'XL'
  suspensionPreference?: 'full-suspension' | 'hardtail' | 'electric'
}

export interface BuilderSelectedItem {
  slot: BuilderSlotKey
  slotLabel: string
  product: StorefrontProduct
  compatibility: ComponentCompatibilityResult | null
}

export interface BikeBuildSummary {
  requirements: BuilderRequirements
  baseBike: StorefrontProduct | null
  components: BuilderSelectedItem[]
  subtotalGbp: number
  estimatedDeliveryGbp: number
  estimatedTotalGbp: number
  remainingBudgetGbp: number | null
  hasIncompatibleItems: boolean
  hasUnverifiedItems: boolean
  hasOutOfStockItems: boolean
  pricingDisclaimer: string
}

export const BUILDER_SLOTS: { key: BuilderSlotKey; label: string; subcategories: string[] }[] = [
  { key: 'forks', label: 'Suspension Fork', subcategories: ['forks'] },
  { key: 'shocks', label: 'Rear Shock', subcategories: ['shocks'] },
  { key: 'wheels', label: 'Wheelset', subcategories: ['wheels'] },
  { key: 'tyres', label: 'Tyres', subcategories: ['tyres'] },
  { key: 'groupsets', label: 'Drivetrain / Groupset', subcategories: ['groupsets'] },
  { key: 'brakes', label: 'Hydraulic Brakes', subcategories: ['brakes'] },
  { key: 'cockpit', label: 'Cockpit (Bars & Stem)', subcategories: ['cockpit'] },
  { key: 'pedals', label: 'Pedals', subcategories: ['pedals'] },
  { key: 'accessories', label: 'Trail Essentials', subcategories: ['tubeless', 'tools', 'lights', 'mudguards'] },
]

export function parseBuilderRequirements(text: string, existing: BuilderRequirements = {}): BuilderRequirements {
  const lower = text.toLowerCase()
  const next: BuilderRequirements = { ...existing }

  const budgetMatch = lower.match(/(?:around|under|budget(?:\s+of)?|max|up\s+to|for)?\s*£\s*([\d,]{3,7})/)
  if (budgetMatch) {
    next.budgetGbp = Number(budgetMatch[1].replace(/,/g, ''))
  }

  if (/\benduro\b/.test(lower)) next.discipline = 'Enduro'
  else if (/\bdownhill\b|\bdh\b|\bgravity\b/.test(lower)) next.discipline = 'Downhill'
  else if (/\btrail\b/.test(lower)) next.discipline = 'Trail'
  else if (/\bxc\b|\bcross\s*country\b/.test(lower)) next.discipline = 'XC'
  else if (/\bdirty?\s*jump\b|\bpumptrack\b/.test(lower)) next.discipline = 'Dirt Jump'

  if (/\be-mtb\b|\belectric\b|\bebike\b|\be-bike\b/.test(lower)) {
    next.suspensionPreference = 'electric'
  } else if (/\bhardtail\b/.test(lower)) {
    next.suspensionPreference = 'hardtail'
  } else if (/\bfull\s*sus/.test(lower)) {
    next.suspensionPreference = 'full-suspension'
  }

  if (/\bbeginner\b|\bfirst\b|\bnew\s+to\b/.test(lower)) next.experience = 'beginner'
  else if (/\badvanced\b|\bexpert\b|\brace\b/.test(lower)) next.experience = 'advanced'
  else if (/\bintermediate\b/.test(lower)) next.experience = 'intermediate'

  const sizeMatch = text.match(/\bsize\s*(S|M|L|XL)\b/i)
  if (sizeMatch) {
    next.frameSize = sizeMatch[1].toUpperCase() as BuilderRequirements['frameSize']
  }

  return next
}

export function recommendInitialBuild(
  products: StorefrontProduct[],
  requirements: BuilderRequirements
): BikeBuildSummary {
  const bikes = products.filter((p) =>
    ['Full Suspension', 'Hardtail', 'Electric MTB'].includes(p.category)
  )

  const budget = requirements.budgetGbp
  const filteredBikes = bikes
    .filter((b) => {
      if (requirements.suspensionPreference === 'electric') return b.category === 'Electric MTB'
      if (requirements.suspensionPreference === 'hardtail') return b.category === 'Hardtail'
      if (requirements.suspensionPreference === 'full-suspension') return b.category === 'Full Suspension'
      return true
    })
    .sort((a, b) => {
      const aStock = a.inStock && (a.stockCount ?? 1) > 0 ? 1 : 0
      const bStock = b.inStock && (b.stockCount ?? 1) > 0 ? 1 : 0
      if (aStock !== bStock) return bStock - aStock
      if (budget) {
        return Math.abs(a.price - budget * 0.85) - Math.abs(b.price - budget * 0.85)
      }
      return a.price - b.price
    })

  const baseBike =
    (budget ? filteredBikes.find((b) => b.price <= budget) : null) || filteredBikes[0] || null

  const selectedComponents: BuilderSelectedItem[] = []
  let runningTotal = baseBike ? baseBike.price : 0

  // Pick compatible pedals + trail essential if within remaining budget
  for (const slotKey of ['pedals', 'accessories'] as BuilderSlotKey[]) {
    const slotDef = BUILDER_SLOTS.find((s) => s.key === slotKey)
    if (!slotDef) continue
    const candidates = products.filter(
      (p) =>
        slotDef.subcategories.includes((p.subcategory || '').toLowerCase()) &&
        p.inStock &&
        (p.stockCount ?? 1) > 0
    )
    const affordable = budget
      ? candidates.find((c) => runningTotal + c.price <= budget)
      : candidates[0]
    if (affordable) {
      const compCheck = evaluateComponentCompatibility(baseBike, affordable)
      if (compCheck.overallStatus !== 'INCOMPATIBLE') {
        selectedComponents.push({
          slot: slotKey,
          slotLabel: slotDef.label,
          product: affordable,
          compatibility: compCheck,
        })
        runningTotal += affordable.price
      }
    }
  }

  return summariseBuild(requirements, baseBike, selectedComponents)
}

export function summariseBuild(
  requirements: BuilderRequirements,
  baseBike: StorefrontProduct | null,
  components: BuilderSelectedItem[]
): BikeBuildSummary {
  const checkedComponents = components.map((item) => ({
    ...item,
    compatibility: evaluateComponentCompatibility(baseBike, item.product),
  }))

  const subtotalGbp =
    (baseBike ? baseBike.price : 0) +
    checkedComponents.reduce((sum, c) => sum + c.product.price, 0)

  const estimatedDeliveryGbp = subtotalGbp === 0 ? 0 : subtotalGbp >= 50 ? 0 : 4.99
  const estimatedTotalGbp = Number((subtotalGbp + estimatedDeliveryGbp).toFixed(2))
  const remainingBudgetGbp =
    typeof requirements.budgetGbp === 'number' ? requirements.budgetGbp - subtotalGbp : null

  const hasIncompatibleItems = checkedComponents.some(
    (c) => c.compatibility?.overallStatus === 'INCOMPATIBLE'
  )
  const hasUnverifiedItems = checkedComponents.some(
    (c) => c.compatibility?.overallStatus === 'UNVERIFIED'
  )
  const hasOutOfStockItems =
    Boolean(baseBike && (!baseBike.inStock || (baseBike.stockCount ?? 0) <= 0)) ||
    checkedComponents.some((c) => !c.product.inStock || (c.product.stockCount ?? 0) <= 0)

  return {
    requirements,
    baseBike,
    components: checkedComponents,
    subtotalGbp,
    estimatedDeliveryGbp,
    estimatedTotalGbp,
    remainingBudgetGbp,
    hasIncompatibleItems,
    hasUnverifiedItems,
    hasOutOfStockItems,
    pricingDisclaimer:
      'Estimate based on live Peak Bikes catalogue pricing. Final delivery, Cycle to Work, or 0% finance terms are confirmed at /checkout.',
  }
}
