import React from 'react'
import type { Metadata } from 'next'
import { LoginGatewayClient } from '@/components/auth/LoginGatewayClient'
import { getSupabasePublicConfig } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: { absolute: 'Sign In — Peak Bikes' },
  robots: { index: false, follow: false, nocache: true },
}

export const dynamic = 'force-dynamic'

export default async function UnifiedLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; redirect?: string }>
}) {
  const { error, next, redirect } = await searchParams
  const redirectParam = next ?? redirect ?? null
  const supabaseConfig = getSupabasePublicConfig()

  return (
    <LoginGatewayClient
      errorCode={error ?? null}
      redirectParam={redirectParam}
      supabaseConfig={supabaseConfig}
    />
  )
}
