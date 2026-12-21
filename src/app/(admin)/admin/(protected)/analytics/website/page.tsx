import React from 'react'
import { Gauge, Plug } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'

export const dynamic = 'force-dynamic'

export default async function WebsiteAnalyticsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'analytics:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>analytics:read</code>
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Gauge size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Website & SEO Performance</h1>
          <p className="text-xs text-av-graphite">
            Traffic, conversion, landing pages, organic search clicks, and Core Web Vitals
          </p>
        </div>
      </div>

      <div className="p-5 rounded-lg bg-av-panel border border-pb-border space-y-2">
        <div className="flex items-center gap-2 text-sm text-av-ivory">
          <Plug size={15} className="text-amber-400" />
          <span>External Analytics Credentials Required</span>
        </div>
        <p className="text-xs text-av-mist leading-relaxed">
          Google Analytics 4 (`NEXT_PUBLIC_GA_MEASUREMENT_ID`), Google Search Console, and PageSpeed
          Insights credentials are not yet configured. Traffic, organic impressions, and Core Web
          Vitals are intentionally shown as unavailable rather than fabricated.
        </p>
      </div>
    </div>
  )
}
