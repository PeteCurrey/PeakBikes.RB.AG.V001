import React from 'react'
import { loadMerchandisingStudioPayload } from '@/lib/admin/merchandising-loader'
import { MerchandisingStudioClient, type StudioTab } from '@/components/admin/merchandising/MerchandisingStudioClient'

export const dynamic = 'force-dynamic'

export async function renderMerchandisingStudioTab(tab: StudioTab) {
  const payload = await loadMerchandisingStudioPayload()
  if (!payload.authorized) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>cms:read</code>
      </div>
    )
  }
  return <MerchandisingStudioClient activeTab={tab} data={payload} />
}
