import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
  isSupabaseConfigured,
} from '@/lib/supabase/server'
import {
  hasPermission,
  requiresMfaForRoles,
  type PermissionKey,
} from '@/lib/admin/permissions'

export type AdminAuthStatus =
  | 'unconfigured'
  | 'unauthenticated'
  | 'inactive'
  | 'mfa_enrollment_required'
  | 'mfa_verification_required'
  | 'authenticated'

export interface AdminUserProfile {
  id: string
  email: string
  fullName: string
  avatarUrl: string | null
  isActive: boolean
  mfaRequiredOverride: boolean | null
  mfaEnrolledAt: string | null
  roles: { slug: string; name: string; mfaRequired: boolean }[]
  permissions: PermissionKey[]
}

export interface AdminSessionContext {
  status: AdminAuthStatus
  profile: AdminUserProfile | null
  aal: 'aal1' | 'aal2'
  mfaRequired: boolean
  mfaEnrolled: boolean
  verifiedTotpFactorId: string | null
}

export async function getAdminSessionContext(): Promise<AdminSessionContext> {
  if (!isSupabaseConfigured()) {
    return {
      status: 'unconfigured',
      profile: null,
      aal: 'aal1',
      mfaRequired: false,
      mfaEnrolled: false,
      verifiedTotpFactorId: null,
    }
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return {
      status: 'unconfigured',
      profile: null,
      aal: 'aal1',
      mfaRequired: false,
      mfaEnrolled: false,
      verifiedTotpFactorId: null,
    }
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    return {
      status: 'unauthenticated',
      profile: null,
      aal: 'aal1',
      mfaRequired: false,
      mfaEnrolled: false,
      verifiedTotpFactorId: null,
    }
  }

  // Query admin_users + roles + permissions via service client (or fallback to user client)
  const db = createSupabaseServiceClient() ?? supabase
  const { data: adminRow, error: adminError } = await db
    .from('admin_users')
    .select(
      `
      id,
      email,
      full_name,
      avatar_url,
      is_active,
      mfa_required_override,
      mfa_enrolled_at,
      admin_user_roles!admin_user_roles_admin_user_id_fkey (
        roles (
          slug,
          name,
          mfa_required,
          role_permissions (
            permissions (
              key
            )
          )
        )
      )
    `
    )
    .eq('id', user.id)
    .single()

  if (adminError || !adminRow || !adminRow.is_active) {
    return {
      status: 'inactive',
      profile: null,
      aal: 'aal1',
      mfaRequired: false,
      mfaEnrolled: false,
      verifiedTotpFactorId: null,
    }
  }

  const roleEntries = ((adminRow.admin_user_roles as unknown[]) ?? [])
    .map((r: any) => r.roles)
    .filter(Boolean)

  const roles = roleEntries.map((r: any) => ({
    slug: String(r.slug),
    name: String(r.name),
    mfaRequired: Boolean(r.mfa_required),
  }))

  const permSet = new Set<PermissionKey>()
  for (const r of roleEntries) {
    for (const rp of (r.role_permissions as any[]) ?? []) {
      if (rp?.permissions?.key) {
        permSet.add(rp.permissions.key as PermissionKey)
      }
    }
  }

  const permissions = Array.from(permSet)
  const mfaRequired = requiresMfaForRoles(
    roles.map((r) => r.slug),
    adminRow.mfa_required_override
  )

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  const aal: 'aal1' | 'aal2' = aalData?.currentLevel === 'aal2' ? 'aal2' : 'aal1'

  const { data: factorsData } = await supabase.auth.mfa.listFactors()
  const verifiedTotp = (factorsData?.totp ?? []).find((f) => f.status === 'verified')
  const mfaEnrolled = Boolean(verifiedTotp)

  const profile: AdminUserProfile = {
    id: adminRow.id,
    email: adminRow.email,
    fullName: adminRow.full_name,
    avatarUrl: adminRow.avatar_url,
    isActive: adminRow.is_active,
    mfaRequiredOverride: adminRow.mfa_required_override,
    mfaEnrolledAt: adminRow.mfa_enrolled_at,
    roles,
    permissions,
  }

  if (mfaRequired && aal !== 'aal2') {
    return {
      status: mfaEnrolled ? 'mfa_verification_required' : 'mfa_enrollment_required',
      profile,
      aal,
      mfaRequired,
      mfaEnrolled,
      verifiedTotpFactorId: verifiedTotp?.id ?? null,
    }
  }

  return {
    status: 'authenticated',
    profile,
    aal,
    mfaRequired,
    mfaEnrolled,
    verifiedTotpFactorId: verifiedTotp?.id ?? null,
  }
}

export class AdminAuthorizationError extends Error {
  public readonly httpStatus: number
  public readonly code: AdminAuthStatus | 'forbidden'

  constructor(message: string, httpStatus: number, code: AdminAuthStatus | 'forbidden') {
    super(message)
    this.httpStatus = httpStatus
    this.code = code
  }
}

/**
 * Mandatory server-side authorisation check for all admin Server Actions & Route Handlers.
 * Enforces active admin status, aal2 MFA for privileged roles, and granular permissions.
 */
export async function requireAdminSession(
  requiredPermission?: PermissionKey
): Promise<{
  ctx: AdminSessionContext
  profile: AdminUserProfile
}> {
  const ctx = await getAdminSessionContext()

  if (ctx.status === 'unconfigured') {
    throw new AdminAuthorizationError(
      'Supabase is not configured. Add credentials to .env.local.',
      503,
      'unconfigured'
    )
  }

  if (ctx.status === 'unauthenticated') {
    throw new AdminAuthorizationError('Authentication required.', 401, 'unauthenticated')
  }

  if (ctx.status === 'inactive') {
    throw new AdminAuthorizationError('Administrator account is inactive or not provisioned.', 403, 'inactive')
  }

  if (ctx.status === 'mfa_enrollment_required') {
    throw new AdminAuthorizationError(
      'Multi-factor authentication (TOTP) enrollment is required for your role.',
      403,
      'mfa_enrollment_required'
    )
  }

  if (ctx.status === 'mfa_verification_required') {
    throw new AdminAuthorizationError(
      'MFA verification (aal2) is required to perform this operation.',
      403,
      'mfa_verification_required'
    )
  }

  if (!ctx.profile || !hasPermission(ctx.profile.permissions, requiredPermission)) {
    throw new AdminAuthorizationError(
      `Missing required permission: ${requiredPermission ?? 'unknown'}`,
      403,
      'forbidden'
    )
  }

  return { ctx, profile: ctx.profile }
}

export async function requireAdminPermission(requiredPermission?: PermissionKey) {
  const { ctx, profile } = await requireAdminSession(requiredPermission)
  return {
    userId: profile.id,
    email: profile.email,
    ctx,
    profile,
  }
}
