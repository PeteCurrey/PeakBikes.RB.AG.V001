export interface VatLine {
  grossGbp: number
  taxRate: number
}

const vatInPence = (grossPence: number, rate: number) =>
  rate > 0 ? Math.round(grossPence - grossPence / (1 + rate)) : 0

/** Splits an amount across weights so the parts always add up to it exactly. */
function allocate(totalPence: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0)
  if (sum <= 0) return weights.map(() => 0)
  let used = 0
  let seen = 0
  return weights.map((weight) => {
    seen += weight
    const upTo = Math.round((totalPence * seen) / sum)
    const part = upTo - used
    used = upTo
    return part
  })
}

/**
 * VAT contained in an order after its discount. The discount and the delivery charge are
 * shared across lines by value, so zero-rated goods carry no VAT and mixed baskets are right.
 */
export function computeOrderVat(
  lines: VatLine[],
  discountGbp: number,
  shippingGbp: number
): { lineVatGbp: number[]; shippingVatGbp: number; totalVatGbp: number } {
  const gross = lines.map((l) => Math.round(l.grossGbp * 100))
  const discounts = allocate(Math.round(discountGbp * 100), gross)
  const net = gross.map((g, i) => Math.max(0, g - discounts[i]))
  const shipping = allocate(Math.round(shippingGbp * 100), net)
  const lineVat = net.map((n, i) => vatInPence(n, lines[i].taxRate))
  const shippingVat = shipping.reduce((sum, s, i) => sum + vatInPence(s, lines[i].taxRate), 0)
  return {
    lineVatGbp: lineVat.map((v) => v / 100),
    shippingVatGbp: shippingVat / 100,
    totalVatGbp: (lineVat.reduce((a, b) => a + b, 0) + shippingVat) / 100,
  }
}
