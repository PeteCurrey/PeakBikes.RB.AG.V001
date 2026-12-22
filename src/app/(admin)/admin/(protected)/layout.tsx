import React from 'react'
import { redirect } from 'next/navigation'
import { getAdminSessionContext } from '@/lib/admin/auth'
import type { PermissionKey } from '@/lib/admin/permissions'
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

  if (ctx.status === 'unconfigured') {
    // Fail closed in production and whenever explicit dev preview is not enabled
    const allowDevPreview =
      process.env.NODE_ENV === 'development' && process.env.ALLOW_DEV_ADMIN_PREVIEW === 'true'
    if (!allowDevPreview) {
      redirect('/admin/login?error=unconfigured')
    }
  }

  const isConfigured = ctx.status !== 'unconfigured'
  if (isConfigured && !ctx.profile) {
    redirect('/admin/login')
  }

  const shellUser = ctx.profile
    ? {
        id: ctx.profile.id,
        email: ctx.profile.email,
        fullName: ctx.profile.fullName,
        roles: ctx.profile.roles,
        permissions: ctx.profile.permissions,
      }
    : {
        id: 'dev-preview',
        email: 'dev-preview@peakbikes.local',
        fullName: 'Dev Preview (Read Only)',
        roles: [] as { slug: string; name: string }[],
        permissions: [] as PermissionKey[],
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
