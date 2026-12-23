import React from 'react'
import { ShieldCheck, ShieldAlert, Lock } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { SYSTEM_ROLES, hasPermission } from '@/lib/admin/permissions'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function UsersAndPermissionsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'users:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-700">
        403 Forbidden — You do not have permission (<code className="text-rose-700">users:read</code>) to view this module.
      </div>
    )
  }

  let users: any[] = []
  if (isConfigured) {
    const db = createSupabaseServiceClient()
    if (db) {
      const { data } = await db
        .from('admin_users')
        .select(
          `
          id, email, full_name, is_active, mfa_required_override, mfa_enrolled_at, last_login_at,
          admin_user_roles!admin_user_roles_admin_user_id_fkey ( roles ( slug, name, mfa_required ) )
        `
        )
        .order('created_at', { ascending: true })
      users = data ?? []
    }
  }

  const rolesList = Object.values(SYSTEM_ROLES)

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="text-xl text-ink tracking-tight">Users & Permissions</h1>
        <p className="text-xs text-muted mt-0.5">
          Role-based access control (RBAC) and mandatory TOTP MFA (aal2) enforcement
        </p>
      </div>

      {/* Staff Directory */}
      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <span className="text-sm text-ink">Administrator Accounts</span>
          <span className="text-xs text-muted">
            {isConfigured ? `${users.length} provisioned` : 'Awaiting Supabase connection'}
          </span>
        </div>
        {!isConfigured ? (
          <div className="p-4 text-xs text-body">
            Connect Supabase and apply <code className="text-ink">202612210001_admin_rbac_mfa_audit.sql</code> to manage live staff accounts and MFA factor resets.
          </div>
        ) : users.length === 0 ? (
          <div className="p-4 text-xs text-body">
            No admin_users records found yet. Follow <code className="text-ink">supabase/migrations/README.md</code> to provision the initial Owner account.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Role(s)</th>
                  <th className="px-4 py-2.5">MFA Policy</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => {
                  const userRoles = ((u.admin_user_roles as any[]) ?? [])
                    .map((r) => r.roles)
                    .filter(Boolean)
                  const mfaReq =
                    typeof u.mfa_required_override === 'boolean'
                      ? u.mfa_required_override
                      : userRoles.some((r) => r.mfa_required)
                  return (
                    <tr key={u.id} className="hover:bg-sunken/40">
                      <td className="px-4 py-2.5">
                        <div className="text-ink">{u.full_name}</div>
                        <div className="text-muted">{u.email}</div>
                      </td>
                      <td className="px-4 py-2.5 text-body">
                        {userRoles.map((r) => r.name).join(', ') || 'None'}
                      </td>
                      <td className="px-4 py-2.5">
                        {mfaReq ? (
                          <span className="inline-flex items-center gap-1 text-success">
                            <ShieldCheck size={13} /> Mandatory (aal2)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-muted">
                            <ShieldAlert size={13} /> Optional
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded border text-xs ${
                            u.is_active
                              ? 'text-success bg-success/10 border-success/30'
                              : 'text-rose-700 bg-rose-500/10 border-rose-500/30'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* System Role Matrix */}
      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center gap-2 text-sm text-ink">
          <Lock size={14} className="text-brand" />
          <span>System Roles & Granular Permission Matrix</span>
        </div>
        <div className="divide-y divide-line">
          {rolesList.map((role) => (
            <div key={role.slug} className="p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm text-ink">{role.name}</span>
                  <span className="ml-2 text-xs font-mono text-muted">({role.slug})</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded border text-xs ${
                    role.mfaRequired
                      ? 'text-success bg-success/10 border-success/30'
                      : 'text-body bg-sunken border-line'
                  }`}
                >
                  {role.mfaRequired ? 'MFA Mandatory (aal2)' : 'MFA Optional'}
                </span>
              </div>
              <p className="text-xs text-muted">{role.description}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {role.permissions.map((p) => (
                  <span
                    key={p}
                    className="px-2 py-0.5 rounded bg-page border border-line text-xs font-mono text-body"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
