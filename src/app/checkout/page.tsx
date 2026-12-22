import React from 'react'
import { CartProvider } from '@/context/CartContext.jsx'
import { EmbeddedCheckoutClient } from '@/components/checkout/EmbeddedCheckoutClient'

export const dynamic = 'force-dynamic'

export default function CheckoutPage() {
  return (
    <CartProvider>
      <EmbeddedCheckoutClient />
    </CartProvider>
  )
}
