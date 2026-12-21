import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { CONSENT_PURPOSES } from '@/lib/admin/crm'
import { ProfileManager } from '@/components/account/ProfileManager'

export const dynamic = 'force-dynamic'

export default async function CustomerProfilePage() {
  const { customer } = await requireCustomerSession()
  const db = createSupabaseServiceClient()

  let consents: Record<string, string> = {}
  let privacyRequests: any[] = []

  if (db) {
    const [consRes, privRes] = await Promise.all([
      db
        .from('customer_consents')
        .select('purpose, status, created_at')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false }),
      db
        .from('customer_privacy_requests')
        .select('id, request_type, status, requested_at')
        .eq('customer_id', customer.id)
        .order('requested_at', { ascending: false })
        .limit(10),
    ])

    for (const p of CONSENT_PURPOSES) {
      const hit = (consRes.data ?? []).find((r: any) => r.purpose === p)
      consents[p] = hit ? hit.status : 'withdrawn'
    }
    privacyRequests = privRes.data ?? []
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-pb-border pb-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-av-accent mb-1.5">Account Management</p>
        <h1 className="text-2xl font-light text-av-ivory tracking-tight">Profile & Privacy</h1>
        <p className="text-sm text-av-mist mt-1">
          Manage your personal details, login credentials, communication consents and UK GDPR preferences.
        </p>
      </div>

      <ProfileManager
        initialProfile={customer}
        initialConsents={consents}
        initialPrivacyRequests={privacyRequests}
      />
    </div>
  )
}
