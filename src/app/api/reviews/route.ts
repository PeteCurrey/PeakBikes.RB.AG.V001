import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { getClientIp, isRateLimited } from '@/lib/rate-limit'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

const schema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(100).optional(),
  body: z.string().trim().min(10).max(2000),
  authorName: z.string().trim().min(1).max(60),
})

const no = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status })

/** Reviews come only from signed-in customers who bought the product, and wait for approval. */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return no('Choose a star rating and write at least a sentence.', 400)

  const session = await getCustomerSessionContext().catch(() => null)
  if (session?.status !== 'authenticated' || !session.customer) return no('Sign in to the account you ordered with to leave a review.', 401)

  const db = createSupabaseServiceClient()
  if (!db) return no('Reviews are not available at the moment.', 503)
  if (await isRateLimited(db, 'review', getClientIp(req), 5, 3600)) return no('Too many attempts. Please try again later.', 429)

  const { productId, rating, title, body, authorName } = parsed.data
  const [bought, earlier] = await Promise.all([
    db.from('orders').select('id, order_items!inner(product_id)')
      .eq('customer_id', session.customer.id).in('payment_status', ['paid', 'partially_refunded'])
      .eq('order_items.product_id', productId).limit(1),
    db.from('product_reviews').select('id').eq('customer_id', session.customer.id).eq('product_id', productId).limit(1),
  ])
  if (bought.error || earlier.error) return no('We could not check your order. Please try again.', 500)
  if (!bought.data?.length) return no('Only customers who have bought this can review it.', 403)
  if (earlier.data?.length) return no('You have already reviewed this product.', 409)

  const { error } = await db.from('product_reviews').insert({
    product_id: productId,
    customer_id: session.customer.id,
    order_id: bought.data[0].id,
    author_name: authorName,
    rating,
    title: title || null,
    body,
    is_verified_purchase: true,
    status: 'pending',
  })
  if (error) {
    console.error('[reviews] save failed', { message: error.message })
    return no('We could not save that. Please try again.', 500)
  }
  return NextResponse.json({ ok: true })
}
