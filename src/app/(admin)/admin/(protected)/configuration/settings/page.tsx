import React from 'react'
import { Settings } from 'lucide-react'
import { getAdminSessionContext } from '@/lib/admin/auth'
import { hasPermission } from '@/lib/admin/permissions'
import { getChatbotSettings } from '@/lib/chatbot/settings'
import { createSupabaseServiceClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { ChatbotSettingsManager, type AiOperationalMetrics } from '@/components/admin/ChatbotSettingsManager'

export const dynamic = 'force-dynamic'

export default async function AdminStoreSettingsPage() {
  const ctx = await getAdminSessionContext()
  const isConfigured = ctx.status !== 'unconfigured'

  if (isConfigured && (!ctx.profile || !hasPermission(ctx.profile.permissions, 'settings:read'))) {
    return (
      <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
        403 Forbidden — Missing permission: <code>settings:read</code>
      </div>
    )
  }

  const canManage = !isConfigured || hasPermission(ctx.profile?.permissions ?? [], 'settings:manage')
  const { settings, source } = await getChatbotSettings()

  let metrics: AiOperationalMetrics = {
    totalTurns: 0,
    externalResearchCount: 0,
    escalationsCount: 0,
    positiveFeedbackPct: null,
    avgLatencyMs: null,
    securityEventsCount: 0,
    recentSecurityEvents: [],
  }

  if (isSupabaseConfigured()) {
    const db = createSupabaseServiceClient()
    if (db) {
      const [evRes, secRes] = await Promise.all([
        db
          .from('ai_assistant_events')
          .select('event_type, used_external_research, escalated_to_human, latency_ms, feedback_rating')
          .order('created_at', { ascending: false })
          .limit(500),
        db
          .from('ai_security_events')
          .select('id, event_type, severity, detail, created_at')
          .order('created_at', { ascending: false })
          .limit(10),
      ])

      const events = evRes.data ?? []
      const turns = events.filter((e: any) => e.event_type !== 'feedback')
      const feedbacks = events.filter((e: any) => e.event_type === 'feedback' && e.feedback_rating != null)
      const positive = feedbacks.filter((e: any) => e.feedback_rating === 1).length
      const latencies = turns
        .map((e: any) => e.latency_ms)
        .filter((n: any): n is number => typeof n === 'number')

      metrics = {
        totalTurns: turns.length,
        externalResearchCount: turns.filter((e: any) => e.used_external_research).length,
        escalationsCount: turns.filter((e: any) => e.escalated_to_human).length,
        positiveFeedbackPct: feedbacks.length > 0 ? Math.round((positive / feedbacks.length) * 100) : null,
        avgLatencyMs:
          latencies.length > 0
            ? Math.round(latencies.reduce((a: number, b: number) => a + b, 0) / latencies.length)
            : null,
        securityEventsCount: (secRes.data ?? []).length,
        recentSecurityEvents: secRes.data ?? [],
      }
    }
  }

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
          <Settings size={18} />
        </div>
        <div>
          <h1 className="text-xl text-av-ivory tracking-tight">Store & AI Assistant Settings</h1>
          <p className="text-xs text-av-graphite">
            Manage AI assistant persona, avatar, provider guardrails, external research domains, and operational telemetry
          </p>
        </div>
      </div>

      <ChatbotSettingsManager
        initialSettings={settings}
        canManage={canManage}
        storageSource={source}
        metrics={metrics}
      />
    </div>
  )
}
