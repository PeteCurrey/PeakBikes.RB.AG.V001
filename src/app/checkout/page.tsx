import React from 'react'
import { CartProvider } from '@/context/CartContext.jsx'
import { getFormCustomer } from '@/lib/services/bikes'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { EmbeddedCheckoutClient } from '@/components/checkout/EmbeddedCheckoutClient'

export const dynamic = 'force-dynamic'

export default async function CheckoutPage() {
  const db = createSupabaseServiceClient()
  const known = db ? await getFormCustomer(db) : { customer: null, savedBikes: [] }
  return (
    <CartProvider>
      <EmbeddedCheckoutClient customer={known.customer} savedBikes={known.savedBikes} />
    </CartProvider>
  )
}
