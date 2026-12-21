import React from 'react'
import { redirect } from 'next/navigation'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { SYSTEM_ROLES } from '@/lib/admin/permissions'
import { AdminShell } from '@/components/admin/AdminShell'

export const dynamic = 'force-dynamic'

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const ctx = await getAdminSessionContext()

  if (ctx.status === 'unauthenticated') {
    redirect('/admin/login')
  }

  if (ctx.status === 'inactive') {
    redirect('/admin/login?error=inactive')
  }

  if (ctx.status === 'mfa_enrollment_required') {
    redirect('/admin/mfa/enroll')
  }

  if (ctx.status === 'mfa_verification_required') {
    redirect('/admin/mfa/verify')
  }

  // When Supabase is not yet configured (.env.local placeholders), allow previewing
  // the shell with an explicit unconfigured banner and zero fake data.
  const isConfigured = ctx.status !== 'unconfigured'
  const shellUser = ctx.profile
    ? {
        id: ctx.profile.id,
        email: ctx.profile.email,
        fullName: ctx.profile.fullName,
        roles: ctx.profile.roles,
        permissions: ctx.profile.permissions,
      }
    : {
        id: 'unconfigured',
        email: 'setup-pending@peakbikes.local',
        fullName: 'Setup Mode',
        roles: [{ slug: 'owner', name: SYSTEM_ROLES.owner.name }],
        permissions: SYSTEM_ROLES.owner.permissions,
      }

  return (
    <AdminShell
      isConfigured={isConfigured}
      aal={ctx.aal}
      mfaEnrolled={ctx.mfaEnrolled}
      mfaRequired={ctx.mfaRequired}
      user={shellUser}
    >
      {children}
    </AdminShell>
  )
}
