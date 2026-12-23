import { WORKSHOP_ADDRESS } from '../../config/facts.ts'

/** Whether we have it, a supplier has it, we cannot say, or nobody has it. */
export type Supply = 'stock' | 'supplier' | 'unconfirmed' | 'none'

export interface Availability {
  label: string
  tone: 'good' | 'order' | 'unsure' | 'none'
  canBuy: boolean
}

export const daysText = (days: number) => (days === 1 ? '1 day' : `${days} days`)

export function availability(item: { supply?: Supply; ownStock?: number; leadTimeDays?: number | null }): Availability {
  const own = item.ownStock ?? 0
  switch (item.supply) {
    case 'stock':
      return { label: `In stock in ${WORKSHOP_ADDRESS.city}${own > 0 && own <= 3 ? `: ${own} left` : ''}`, tone: 'good', canBuy: true }
    case 'supplier':
      return {
        label: item.leadTimeDays != null ? `Available to order, usually ${daysText(item.leadTimeDays)}` : 'Available to order',
        tone: 'order', canBuy: true,
      }
    case 'unconfirmed':
      return { label: 'Stock not confirmed. Ask us before you travel.', tone: 'unsure', canBuy: false }
    default:
      return { label: 'Unavailable', tone: 'none', canBuy: false }
  }
}

/** Where a quantity would come from: all from our own stock, or all from the supplier. The checkout uses the same rule. */
export function supplyForQuantity(
  variant: { supply?: Supply; ownStock?: number; supplierStock?: number; leadTimeDays?: number | null }, qty: number
): { supply?: Supply; ownStock?: number; leadTimeDays?: number | null } {
  if ((variant.ownStock ?? 0) >= qty) return { supply: 'stock', ownStock: variant.ownStock }
  if ((variant.supplierStock ?? 0) >= qty) return { supply: 'supplier', leadTimeDays: variant.leadTimeDays }
  return variant
}

export const TONES: Record<Availability['tone'], string> = {
  good: 'text-success', order: 'text-ink', unsure: 'text-amber-800', none: 'text-red-700',
}
