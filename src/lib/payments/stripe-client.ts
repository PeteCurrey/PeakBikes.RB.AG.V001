import Stripe from 'stripe'

let cachedStripe: Stripe | null = null

export function toPence(gbp: number): number {
  return Math.round(Number(gbp) * 100)
}

export function isProductionDeployment(): boolean {
  return process.env.VERCEL_ENV === 'production'
}

export function validateStripeEnvironment(): {
  valid: boolean
  mode: 'test' | 'live' | 'unconfigured' | 'mismatch'
  reason?: string
} {
  const secret = process.env.STRIPE_SECRET_KEY?.trim()
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim()
  if (!secret) {
    return { valid: false, mode: 'unconfigured', reason: 'STRIPE_SECRET_KEY is not configured.' }
  }

  const isProd = isProductionDeployment()
  const secretIsLive = secret.startsWith('sk_live_') || secret.startsWith('rk_live_')
  const secretIsTest = secret.startsWith('sk_test_')
  const pkIsLive = Boolean(publishable && publishable.startsWith('pk_live_'))
  const pkIsTest = Boolean(publishable && publishable.startsWith('pk_test_'))

  if (isProd) {
    if (secretIsTest || pkIsTest) {
      return {
        valid: false,
        mode: 'mismatch',
        reason: 'Test Stripe keys are strictly prohibited in production.',
      }
    }
    if (secretIsLive && (!publishable || pkIsLive)) {
      return { valid: true, mode: 'live' }
    }
    return { valid: false, mode: 'mismatch', reason: 'Invalid or mismatched production Stripe keys.' }
  }

  // Non-production (local, staging, preview): live keys strictly prohibited
  if (secretIsLive || pkIsLive) {
    return {
      valid: false,
      mode: 'mismatch',
      reason: 'Live Stripe keys are strictly prohibited in sandbox/staging mode.',
    }
  }
  if (secretIsTest && (!publishable || pkIsTest)) {
    return { valid: true, mode: 'test' }
  }
  return { valid: false, mode: 'mismatch', reason: 'Stripe test-mode keys (sk_test_ / pk_test_) required.' }
}

export function isStripeTestModeConfigured(): boolean {
  const env = validateStripeEnvironment()
  return env.valid && env.mode === 'test'
}

export function isStripeCheckoutConfigured(): {
  configured: boolean
  mode: 'test' | 'live' | 'unconfigured' | 'mismatch'
  reason?: string
} {
  const env = validateStripeEnvironment()
  if (!env.valid) {
    return { configured: false, mode: env.mode, reason: env.reason }
  }
  if (env.mode === 'live' && process.env.STRIPE_LIVE_PAYMENTS_ENABLED !== 'true') {
    return {
      configured: false,
      mode: 'live',
      reason: 'Live Stripe payments require explicit STRIPE_LIVE_PAYMENTS_ENABLED=true verification.',
    }
  }
  return { configured: true, mode: env.mode }
}

export function isValidStripePublishableKeyForMode(
  publishableKey: string,
  expectedMode?: 'test' | 'live'
): boolean {
  const pk = publishableKey.trim()
  if (!pk) return false
  if (expectedMode === 'live') return pk.startsWith('pk_live_')
  if (expectedMode === 'test') return pk.startsWith('pk_test_')
  const isProd = process.env.NEXT_PUBLIC_VERCEL_ENV === 'production'
  return isProd ? pk.startsWith('pk_live_') : pk.startsWith('pk_test_')
}

export function isStripePublishableTestKeyConfigured(): boolean {
  const pk = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim()
  return Boolean(pk && pk.startsWith('pk_test_'))
}

export function getStripeServerClient(): Stripe | null {
  const secret = process.env.STRIPE_SECRET_KEY?.trim()
  if (!secret) return null
  const env = validateStripeEnvironment()
  if (!env.valid) {
    throw new Error(env.reason || 'Invalid Stripe environment configuration.')
  }
  if (!cachedStripe) {
    cachedStripe = new Stripe(secret)
  }
  return cachedStripe
}

export function buildOrderCheckoutLineItems(params: {
  orderNumber: string
  totalGbp: number
  subtotalGbp: number
  shippingTotalGbp: number
  discountTotalGbp: number
  items: Array<{
    product_name: string
    variant_title: string
    qty_ordered: number
    line_total_gbp: number
  }>
}): Stripe.Checkout.SessionCreateParams.LineItem[] {
  const totalPence = toPence(params.totalGbp)
  if (totalPence <= 0) return []

  // When no order-level discount applies, send itemised lines + shipping
  if (toPence(params.discountTotalGbp) === 0) {
    const lines: Stripe.Checkout.SessionCreateParams.LineItem[] = params.items.map((item) => {
      const unitGrossPence = Math.round(toPence(item.line_total_gbp) / item.qty_ordered)
      return {
        quantity: item.qty_ordered,
        price_data: {
          currency: 'gbp',
          unit_amount: unitGrossPence,
          product_data: {
            name: `${item.product_name} (${item.variant_title})`,
          },
        },
      }
    })

    const shippingPence = toPence(params.shippingTotalGbp)
    if (shippingPence > 0) {
      lines.push({
        quantity: 1,
        price_data: {
          currency: 'gbp',
          unit_amount: shippingPence,
          product_data: {
            name: 'UK Delivery',
          },
        },
      })
    }

    const sumPence = lines.reduce(
      (s, l) => s + (l.price_data?.unit_amount ?? 0) * (l.quantity ?? 1),
      0
    )
    if (sumPence === totalPence) {
      return lines
    }
  }

  // Authoritative single-total fallback when discounts/rounding apply so Stripe matches order.total_gbp to the exact penny
  return [
    {
      quantity: 1,
      price_data: {
        currency: 'gbp',
        unit_amount: totalPence,
        product_data: {
          name: `Peak Bikes Order ${params.orderNumber}`,
        },
      },
    },
  ]
}
