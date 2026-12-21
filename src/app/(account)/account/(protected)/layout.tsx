import React from 'react'
import { redirect } from 'next/navigation'
import { getCustomerSessionContext } from '@/lib/customer/auth'
import { AccountShell } from '@/components/account/AccountShell'

export const dynamic = 'force-dynamic'

export default async function ProtectedAccountLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const ctx = await getCustomerSessionContext()

  if (ctx.status === 'unauthenticated' || ctx.status === 'unconfigured') {
    redirect('/account/login')
  }

  if (ctx.status === 'email_unverified') {
    redirect('/account/login?error=verify_email')
  }

  if (ctx.status === 'account_conflict' || !ctx.customer) {
    redirect('/account/login?error=conflict')
  }

  return (
    <AccountShell
      customer={{
        id: ctx.customer.id,
        email: ctx.customer.email,
        firstName: ctx.customer.firstName,
        lastName: ctx.customer.lastName,
        hasAvatar: ctx.customer.hasAvatar,
      }}
    >
      {children}
    </AccountShell>
  )
}
