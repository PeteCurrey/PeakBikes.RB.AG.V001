export interface VatBreakdown {
  grossGbp: number
  netGbp: number
  vatGbp: number
  vatRate: number
}

function round2(val: number): number {
  return Math.round(val * 100) / 100
}

/**
 * Peak Bikes public pricing is VAT-inclusive.
 * Example: £1,200.00 inc 20% VAT -> gross £1,200.00, net £1,000.00, vat £200.00.
 */
export function computeVatBreakdownFromGross(
  grossGbp: number,
  vatRate: number = 0.2
): VatBreakdown {
  const gross = round2(Math.max(0, grossGbp))
  if (vatRate <= 0) {
    return { grossGbp: gross, netGbp: gross, vatGbp: 0, vatRate: 0 }
  }
  const net = round2(gross / (1 + vatRate))
  const vat = round2(gross - net)
  return { grossGbp: gross, netGbp: net, vatGbp: vat, vatRate }
}

export function formatVatDisplayPrice(params: {
  grossGbp: number
  vatRate?: number
  mode: 'inc_vat' | 'exc_vat'
}): { displayGbp: number; label: string; breakdown: VatBreakdown } {
  const breakdown = computeVatBreakdownFromGross(params.grossGbp, params.vatRate ?? 0.2)
  if (params.mode === 'exc_vat') {
    return {
      displayGbp: breakdown.netGbp,
      label: 'ex. VAT',
      breakdown,
    }
  }
  return {
    displayGbp: breakdown.grossGbp,
    label: 'inc. VAT',
    breakdown,
  }
}
