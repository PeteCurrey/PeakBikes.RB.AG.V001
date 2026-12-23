import React from 'react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { ReviewsModerationList } from '@/components/admin/ReviewsModerationList'

export const dynamic = 'force-dynamic'

export default async function AdminReviewsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'reviews:moderate'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — Missing permission: <code>reviews:moderate</code>
      </div>
    )
  }

  let reviews: any[] = []
  let isDbReady = false
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data, error } = await db
        .from('product_reviews')
        .select('*, products ( name )')
        .order('created_at', { ascending: false })
        .limit(100)
      if (!error) {
        isDbReady = true
        reviews = data ?? []
      }
    }
  }

  return <ReviewsModerationList initialReviews={reviews} isDbReady={isDbReady} />
}
