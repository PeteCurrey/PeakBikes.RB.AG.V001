import React from 'react'
import { CustomerLoginClient } from '@/components/auth/CustomerLoginClient'
import { getSupabasePublicConfig } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default function CustomerLoginPage() {
  const supabaseConfig = getSupabasePublicConfig()
  return <CustomerLoginClient supabaseConfig={supabaseConfig} />
}
