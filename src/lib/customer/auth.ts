import { cache } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
  isSupabaseConfigured,
} from '@/lib/supabase/server'
import { recordAuditLog } from '@/lib/admin/audit'
import {
  resolveVerifiedCustomerLinkAction,
  type CustomerLinkCandidate,
} from '@/lib/customer/validation'

export type CustomerAuthStatus =
  | 'unconfigured'
  | 'unauthenticated'
  | 'email_unverified'
  | 'account_conflict'
  | 'authenticated'

export interface CustomerProfile {
  id: string
  authUserId: string
  email: string
  firstName: string | null
  lastName: string | null
  phone: string | null
  preferredUnits: 'metric' | 'imperial'
  marketingOptIn: boolean
  emailVerifiedAt: string | null
  createdAt: string
  hasAvatar?: boolean
}

export interface CustomerSessionContext {
  status: CustomerAuthStatus
  user: { id: string; email: string; emailConfirmedAt: string | null } | null
  customer: CustomerProfile | null
}

function mapCustomerRow(row: any): CustomerProfile {
  return {
    id: String(row.id),
    authUserId: String(row.auth_user_id),
    email: String(row.email),
    firstName: row.first_name ?? null,
    lastName: row.last_name ?? null,
    phone: row.phone ?? null,
    preferredUnits: row.preferred_units === 'imperial' ? 'imperial' : 'metric',
    marketingOptIn: Boolean(row.marketing_opt_in),
    emailVerifiedAt: row.email_verified_at ?? null,
    createdAt: String(row.created_at),
  }
}

async function resolveOrLinkVerifiedCustomer(user: User): Promise<{
  status: 'authenticated' | 'email_unverified' | 'account_conflict'
  customer: CustomerProfile | null
}> {
  const email = (user.email ?? '').trim().toLowerCase()
  const emailConfirmedAt = user.email_confirmed_at ?? null
  if (!emailConfirmedAt || !email) {
    return { status: 'email_unverified', customer: null }
  }

  const db = createSupabaseServiceClient()
  if (!db) {
    // Fallback to user-scoped SSR client if service role is unavailable
    const supabase = await createSupabaseServerClient()
    if (!supabase) return { status: 'account_conflict', customer: null }
    const { data: existing } = await supabase
      .from('customers')
      .select('id, auth_user_id, email, first_name, last_name, phone, preferred_units, marketing_opt_in, email_verified_at, created_at')
      .eq('auth_user_id', user.id)
      .maybeSingle()

    if (!existing) return { status: 'account_conflict', customer: null }
    return { status: 'authenticated', customer: mapCustomerRow(existing) }
  }

  // 1. Fast path: already linked by auth_user_id
  const { data: linkedRow } = await db
    .from('customers')
    .select('id, auth_user_id, email, first_name, last_name, phone, preferred_units, marketing_opt_in, email_verified_at, created_at')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  if (linkedRow) {
    // Keep verified email synced if customer completed an email-change verification
    if (linkedRow.email !== email) {
      const { data: emailConflict } = await db
        .from('customers')
        .select('id')
        .eq('email', email)
        .neq('id', linkedRow.id)
        .maybeSingle()

      if (!emailConflict) {
        const { data: updated } = await db
          .from('customers')
          .update({
            email,
            email_verified_at: emailConfirmedAt,
            updated_at: new Date().toISOString(),
          })
          .eq('id', linkedRow.id)
          .select('id, auth_user_id, email, first_name, last_name, phone, preferred_units, marketing_opt_in, email_verified_at, created_at')
          .single()

        if (updated) {
          return { status: 'authenticated', customer: mapCustomerRow(updated) }
        }
      }
    }
    return { status: 'authenticated', customer: mapCustomerRow(linkedRow) }
  }

  // 2. Lookup by verified normalised email to link existing CRM/order customer safely
  const { data: emailMatches } = await db
    .from('customers')
    .select('id, email, auth_user_id')
    .eq('email', email)

  const candidates = (emailMatches ?? []) as CustomerLinkCandidate[]
  const decision = resolveVerifiedCustomerLinkAction({
    authUserId: user.id,
    emailConfirmedAt,
    matchingCustomers: candidates,
  })

  if (decision.action === 'reject_unverified') {
    return { status: 'email_unverified', customer: null }
  }

  if (decision.action === 'ambiguous_duplicate' || decision.action === 'conflict_claimed') {
    await recordAuditLog({
      actorId: null,
      actorEmail: email,
      action: 'customer.account_link_blocked',
      entityType: 'customer',
      entityId: user.id,
      afterData: { reason: decision.action, matchCount: candidates.length },
    })
    return { status: 'account_conflict', customer: null }
  }

  if (decision.action === 'already_linked') {
    const { data: ownedRow } = await db
      .from('customers')
      .select('id, auth_user_id, email, first_name, last_name, phone, preferred_units, marketing_opt_in, email_verified_at, created_at')
      .eq('id', decision.customer.id)
      .eq('auth_user_id', user.id)
      .maybeSingle()

    if (ownedRow) {
      return { status: 'authenticated', customer: mapCustomerRow(ownedRow) }
    }
    return { status: 'account_conflict', customer: null }
  }

  if (decision.action === 'link_existing') {
    const { data: linked, error } = await db
      .from('customers')
      .update({
        auth_user_id: user.id,
        email_verified_at: emailConfirmedAt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', decision.customer.id)
      .is('auth_user_id', null)
      .select('id, auth_user_id, email, first_name, last_name, phone, preferred_units, marketing_opt_in, email_verified_at, created_at')
      .single()

    if (error || !linked) {
      // Re-check if a concurrent request (e.g. router.push + router.refresh) just linked this row
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data: justLinked } = await db
          .from('customers')
          .select('id, auth_user_id, email, first_name, last_name, phone, preferred_units, marketing_opt_in, email_verified_at, created_at')
          .eq('auth_user_id', user.id)
          .maybeSingle()
        if (justLinked) {
          return { status: 'authenticated', customer: mapCustomerRow(justLinked) }
        }
        await new Promise((r) => setTimeout(r, 50))
      }
      return { status: 'account_conflict', customer: null }
    }

    await recordAuditLog({
      actorId: null,
      actorEmail: email,
      action: 'customer.account_linked',
      entityType: 'customer',
      entityId: linked.id,
      afterData: { authUserId: user.id, method: 'verified_email_match' },
    })

    return { status: 'authenticated', customer: mapCustomerRow(linked) }
  }

  // 3. Create new customer record for verified user
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  const { data: created, error: createErr } = await db
    .from('customers')
    .insert({
      auth_user_id: user.id,
      email,
      first_name: typeof meta.first_name === 'string' ? meta.first_name.trim() || null : null,
      last_name: typeof meta.last_name === 'string' ? meta.last_name.trim() || null : null,
      email_verified_at: emailConfirmedAt,
      marketing_opt_in: false,
    })
    .select('id, auth_user_id, email, first_name, last_name, phone, preferred_units, marketing_opt_in, email_verified_at, created_at')
    .single()

  if (createErr || !created) {
    return { status: 'account_conflict', customer: null }
  }

  await recordAuditLog({
    actorId: null,
    actorEmail: email,
    action: 'customer.account_created',
    entityType: 'customer',
    entityId: created.id,
    afterData: { authUserId: user.id },
  })

  return { status: 'authenticated', customer: mapCustomerRow(created) }
}

export const getCustomerSessionContext = cache(async (): Promise<CustomerSessionContext> => {
  if (!isSupabaseConfigured()) {
    return { status: 'unconfigured', user: null, customer: null }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { status: 'unconfigured', user: null, customer: null }
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return { status: 'unauthenticated', user: null, customer: null }
  }

  const resolved = await resolveOrLinkVerifiedCustomer(user)
  return {
    status: resolved.status,
    user: {
      id: user.id,
      email: user.email ?? '',
      emailConfirmedAt: user.email_confirmed_at ?? null,
    },
    customer: resolved.customer
      ? {
          ...resolved.customer,
          hasAvatar: Boolean(user.user_metadata?.avatar_path),
        }
      : null,
  }
})

export class CustomerAuthorizationError extends Error {
  public readonly httpStatus: number
  public readonly code: CustomerAuthStatus

  constructor(message: string, httpStatus: number, code: CustomerAuthStatus) {
    super(message)
    this.httpStatus = httpStatus
    this.code = code
  }
}

/**
 * Mandatory server-side authorisation check for all customer dashboard pages,
 * Server Actions, and /api/account/* Route Handlers.
 */
export async function requireCustomerSession(): Promise<{
  user: { id: string; email: string; emailConfirmedAt: string | null }
  customer: CustomerProfile
}> {
  const ctx = await getCustomerSessionContext()

  if (ctx.status === 'unconfigured') {
    throw new CustomerAuthorizationError(
      'Supabase is not configured.',
      503,
      'unconfigured'
    )
  }

  if (ctx.status === 'unauthenticated' || !ctx.user) {
    throw new CustomerAuthorizationError(
      'Authentication required.',
      401,
      'unauthenticated'
    )
  }

  if (ctx.status === 'email_unverified') {
    throw new CustomerAuthorizationError(
      'Please verify your email address before accessing your account.',
      403,
      'email_unverified'
    )
  }

  if (ctx.status === 'account_conflict' || !ctx.customer) {
    throw new CustomerAuthorizationError(
      'Unable to resolve your customer profile safely. Please contact Peak Bikes support.',
      403,
      'account_conflict'
    )
  }

  return { user: ctx.user, customer: ctx.customer }
}
