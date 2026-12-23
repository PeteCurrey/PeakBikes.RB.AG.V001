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
export async function applyStatus(db: SupabaseClient, productId: string, wanted: string, current: string) {
  const onSale = (status: string) => status === 'published' || status === 'scheduled'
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
