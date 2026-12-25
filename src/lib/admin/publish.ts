import type { SupabaseClient } from '@supabase/supabase-js'

/** What a product still needs before it can go on sale. */
export async function publishProblems(db: SupabaseClient, productId: string): Promise<string[]> {
  const { data, error } = await db.rpc('product_publish_problems', { p_product_id: productId })
  if (error) throw new Error(`product_publish_problems: ${error.message}`)
  return (data as string[] | null) ?? []
}

export const publishError = (problems: string[]) => `This cannot be published yet. It needs: ${problems.join('; ')}.`

/**
 * Changes a product's status once the rest of it is saved. An incomplete product keeps its old
 * status, and the reason comes back as a notice.
 */
export async function applyStatus(db: SupabaseClient, productId: string, wanted: string, current: string, publishAt?: string | null) {
  const onSale = (status: string) => status === 'published' || status === 'scheduled'
  if (wanted === 'scheduled' && !publishAt) return { status: current, notice: 'Saved, but it has no date to go on sale. Choose a date and time.' }
  if (wanted === current) return { status: current, notice: null }
  if (onSale(wanted) && !onSale(current)) {
    const problems = await publishProblems(db, productId)
    if (problems.length > 0) return { status: current, notice: `Saved, but not on sale. ${publishError(problems)}` }
  }
  const { error } = await db
    .from('products')
    .update({ status: wanted, ...(wanted === 'published' && { published_at: new Date().toISOString() }), updated_at: new Date().toISOString() })
    .eq('id', productId)
  if (error) return { status: current, notice: error.message }
  return { status: wanted, notice: null }
}

/**
 * Puts scheduled products on sale once their time has come. A product that has lost something it
 * needs goes back to draft, and staff are told why.
 */
export async function publishDueProducts(db: SupabaseClient, now = new Date()) {
  const result = { published: 0, returnedToDraft: 0 }
  const { data: due, error } = await db
    .from('products')
    .select('id, name')
    .eq('status', 'scheduled')
    .lte('scheduled_publish_at', now.toISOString())
    .order('scheduled_publish_at')
    .limit(200)
  if (error) throw new Error(`publishDueProducts: ${error.message}`)

  for (const product of due) {
    const problems = await publishProblems(db, product.id)
    const ready = problems.length === 0
    const { data: changed, error: updateError } = await db
      .from('products')
      .update({ status: ready ? 'published' : 'draft', ...(ready && { published_at: now.toISOString() }), updated_at: now.toISOString() })
      .eq('id', product.id)
      .eq('status', 'scheduled') // staff may have changed it meanwhile
      .select('id')
    if (updateError) throw new Error(`publishDueProducts: ${updateError.message}`)
    if (!changed?.length) continue
    if (ready) result.published++
    else {
      result.returnedToDraft++
      await db.from('admin_notifications').insert({
        title: `Not put on sale: ${product.name}`, body: publishError(problems), severity: 'warning', action_url: '/admin/products',
      })
    }
  }
  return result
}
