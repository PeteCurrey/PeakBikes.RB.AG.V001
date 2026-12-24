import type { SupabaseClient } from '@supabase/supabase-js'
import { canCustomerAccessMembershipPlan } from './entitlement-rules'

export interface MembershipPlan {
  id: string
  slug: 'peak_club_plus_monthly' | 'peak_club_plus_annual'
  name: string
  billing_interval: 'month' | 'year'
  price_gbp: number
  vat_rate: number
}

/** The plans this customer may join, cheapest first. Prices always come from the database. */
export async function visibleMembershipPlans(db: SupabaseClient | null, email: string): Promise<MembershipPlan[]> {
  if (!db) return []
  const { data } = await db
    .from('membership_plans')
    .select('id, slug, name, billing_interval, price_gbp, vat_rate, currency, is_public, is_active')
    .eq('is_active', true)
    .order('price_gbp', { ascending: true })
  return (data ?? []).filter((plan) =>
    canCustomerAccessMembershipPlan({
      isPublic: Boolean(plan.is_public),
      isActive: Boolean(plan.is_active),
      customerEmail: email,
      vercelEnv: process.env.VERCEL_ENV,
      allowlistEmails: process.env.PEAK_CLUB_TEST_ALLOWLIST_EMAILS,
    })
  ) as unknown as MembershipPlan[]
}

/** What a year costs less than twelve months, or null when there is nothing to compare or save. */
export function annualSaving(plans: Pick<MembershipPlan, 'billing_interval' | 'price_gbp'>[]): number | null {
  const month = plans.find((plan) => plan.billing_interval === 'month')
  const year = plans.find((plan) => plan.billing_interval === 'year')
  if (!month || !year) return null
  const pence = Math.round(Number(month.price_gbp) * 100) * 12 - Math.round(Number(year.price_gbp) * 100)
  return pence > 0 ? pence / 100 : null
}
