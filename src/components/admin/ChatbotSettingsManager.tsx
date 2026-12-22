'use client'

import React, { useState, useRef } from 'react'
import {
  Bot,
  Sparkles,
  Upload,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  MessageCircle,
  Compass,
  Trash2,
  ShieldAlert,
  Activity,
} from 'lucide-react'
import { DEFAULT_CHATBOT_SETTINGS, type ChatbotSettings } from '@/lib/chatbot/schema'

export interface AiOperationalMetrics {
  totalTurns: number
  externalResearchCount: number
  escalationsCount: number
  positiveFeedbackPct: number | null
  avgLatencyMs: number | null
  securityEventsCount: number
  recentSecurityEvents: {
    id: string
    event_type: string
    severity: string
    detail: string
    created_at: string
  }[]
}

interface ChatbotSettingsManagerProps {
  initialSettings: ChatbotSettings
  canManage: boolean
  storageSource: string
  metrics?: AiOperationalMetrics
}

export function ChatbotSettingsManager({
  initialSettings,
  canManage,
  storageSource,
  metrics,
}: ChatbotSettingsManagerProps) {
  const [form, setForm] = useState<ChatbotSettings>(initialSettings)
  const [domainsText, setDomainsText] = useState(
    (initialSettings.approvedResearchDomains || []).join(', ')
  )
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleNameChange = (nextName: string) => {
    setForm((prev) => {
      const wasDefaultLauncher = prev.launcherLabel === `Ask ${prev.name}` || prev.launcherLabel === 'Ask Sam'
      return {
        ...prev,
        name: nextName,
        launcherLabel: wasDefaultLauncher && nextName.trim() ? `Ask ${nextName.trim()}` : prev.launcherLabel,
      }
    })
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setStatusMessage({ type: 'error', text: 'Please select an image file (PNG, JPG, WebP, or SVG).' })
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setStatusMessage({ type: 'error', text: 'Avatar image must be under 2 MB.' })
      return
    }

    setUploading(true)
    setStatusMessage(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('bucket', 'brand-assets')

      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        body: fd,
      })
      const data = await res.json()
      if (!res.ok || !data?.ok || !data?.url) {
        throw new Error(data?.error || 'Avatar upload failed. You can also paste an image URL below.')
      }
      setForm((prev) => ({ ...prev, avatarUrl: data.url }))
      setStatusMessage({ type: 'success', text: 'Avatar uploaded. Click Save Changes to publish.' })
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Upload failed.',
      })
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canManage) return

    const parsedDomains = domainsText
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter((d) => d.length >= 3)

    setSaving(true)
    setStatusMessage(null)
    try {
      const res = await fetch('/api/admin/settings/chatbot', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          approvedResearchDomains:
            parsedDomains.length > 0 ? parsedDomains : DEFAULT_CHATBOT_SETTINGS.approvedResearchDomains,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Failed to save chatbot settings.')
      }
      setForm(data.settings)
      setDomainsText((data.settings.approvedResearchDomains || []).join(', '))
      setStatusMessage({
        type: 'success',
        text: 'Chatbot settings saved and live on the storefront.',
      })
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save settings.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefaults = () => {
    setForm(DEFAULT_CHATBOT_SETTINGS)
    setDomainsText(DEFAULT_CHATBOT_SETTINGS.approvedResearchDomains.join(', '))
    setStatusMessage(null)
  }

  return (
    <div className="space-y-6">
      {/* Operational Analytics Summary */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-lg bg-av-panel border border-pb-border">
            <div className="text-[11px] uppercase tracking-wider text-av-graphite">Chat Turns</div>
            <div className="text-lg font-medium text-av-ivory mt-1">{metrics.totalTurns}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-av-panel border border-pb-border">
            <div className="text-[11px] uppercase tracking-wider text-av-graphite">Web Research</div>
            <div className="text-lg font-medium text-av-ivory mt-1">{metrics.externalResearchCount}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-av-panel border border-pb-border">
            <div className="text-[11px] uppercase tracking-wider text-av-graphite">Escalations</div>
            <div className="text-lg font-medium text-av-ivory mt-1">{metrics.escalationsCount}</div>
          </div>
          <div className="p-3.5 rounded-lg bg-av-panel border border-pb-border">
            <div className="text-[11px] uppercase tracking-wider text-av-graphite">Helpful Score</div>
            <div className="text-lg font-medium text-av-ivory mt-1">
              {metrics.positiveFeedbackPct != null ? `${metrics.positiveFeedbackPct}%` : '—'}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-av-panel border border-pb-border">
            <div className="text-[11px] uppercase tracking-wider text-av-graphite">Avg Latency</div>
            <div className="text-lg font-medium text-av-ivory mt-1">
              {metrics.avgLatencyMs != null ? `${metrics.avgLatencyMs}ms` : '—'}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-av-panel border border-pb-border">
            <div className="text-[11px] uppercase tracking-wider text-av-graphite">Security Events</div>
            <div className="text-lg font-medium text-av-ivory mt-1">{metrics.securityEventsCount}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Settings Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-lg bg-av-panel border border-pb-border p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-pb-border pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded bg-av-accent/15 border border-av-accent/40 flex items-center justify-center text-av-accent">
                <Bot size={16} />
              </div>
              <div>
                <h2 className="text-sm font-medium text-av-ivory">AI Shopping Assistant Configuration</h2>
                <p className="text-xs text-av-graphite">
                  Identity, avatar, AI provider, research domains & guardrails ({storageSource})
                </p>
              </div>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-av-raised border border-pb-border text-xs text-av-mist hover:text-av-ivory transition-colors"
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center justify-between gap-3 p-3 rounded-md bg-av-canvas border border-pb-border cursor-pointer">
              <div>
                <div className="text-xs font-medium text-av-ivory">Enable Assistant</div>
                <div className="text-[11px] text-av-graphite">Show on storefront</div>
              </div>
              <input
                type="checkbox"
                checked={form.enabled}
                disabled={!canManage}
                onChange={(e) => setForm((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="h-4 w-4 accent-[#2DD4BF]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-md bg-av-canvas border border-pb-border cursor-pointer">
              <div>
                <div className="text-xs font-medium text-av-ivory">Proactive Nudges</div>
                <div className="text-[11px] text-av-graphite">Only if consented</div>
              </div>
              <input
                type="checkbox"
                checked={form.proactiveNudgesEnabled}
                disabled={!canManage}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, proactiveNudgesEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-[#2DD4BF]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-md bg-av-canvas border border-pb-border cursor-pointer">
              <div>
                <div className="text-xs font-medium text-av-ivory">External Research</div>
                <div className="text-[11px] text-av-graphite">Approved cycling press</div>
              </div>
              <input
                type="checkbox"
                checked={form.externalResearchEnabled}
                disabled={!canManage}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, externalResearchEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-[#2DD4BF]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-md bg-av-canvas border border-pb-border cursor-pointer">
              <div>
                <div className="text-xs font-medium text-av-ivory">Trail Assistant</div>
                <div className="text-[11px] text-av-graphite">Discovery &amp; support</div>
              </div>
              <input
                type="checkbox"
                checked={form.trailAssistantEnabled}
                disabled={!canManage}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, trailAssistantEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-[#2DD4BF]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-md bg-av-canvas border border-pb-border cursor-pointer">
              <div>
                <div className="text-xs font-medium text-av-ivory">AI Bike Builder</div>
                <div className="text-[11px] text-av-graphite">/builder &amp; compatibility</div>
              </div>
              <input
                type="checkbox"
                checked={form.bikeBuilderEnabled}
                disabled={!canManage}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, bikeBuilderEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-[#2DD4BF]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-md bg-av-canvas border border-pb-border cursor-pointer">
              <div>
                <div className="text-xs font-medium text-av-ivory">AI Style Pit Crew</div>
                <div className="text-[11px] text-av-graphite">Technical specialist</div>
              </div>
              <input
                type="checkbox"
                checked={form.pitCrewEnabled}
                disabled={!canManage}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, pitCrewEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-[#2DD4BF]"
              />
            </label>
          </div>

          {/* Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-av-mist mb-1.5" htmlFor="chatbot-name">
                Assistant Name
              </label>
              <input
                id="chatbot-name"
                type="text"
                value={form.name}
                disabled={!canManage}
                maxLength={40}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent disabled:opacity-60"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-av-mist mb-1.5" htmlFor="chatbot-role">
                Role Subtitle
              </label>
              <input
                id="chatbot-role"
                type="text"
                value={form.roleTitle}
                disabled={!canManage}
                maxLength={60}
                onChange={(e) => setForm((prev) => ({ ...prev, roleTitle: e.target.value }))}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent disabled:opacity-60"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-av-mist mb-1.5" htmlFor="chatbot-launcher">
                Launcher Label
              </label>
              <input
                id="chatbot-launcher"
                type="text"
                value={form.launcherLabel}
                disabled={!canManage}
                maxLength={30}
                onChange={(e) => setForm((prev) => ({ ...prev, launcherLabel: e.target.value }))}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory focus:outline-none focus:border-av-accent disabled:opacity-60"
                required
              />
            </div>
          </div>

          {/* Avatar Management */}
          <div className="space-y-2.5">
            <label className="block text-xs text-av-mist">Assistant Avatar</label>
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-av-canvas border border-av-accent/40 flex items-center justify-center overflow-hidden shrink-0">
                {form.avatarUrl ? (
                  <img
                    src={form.avatarUrl}
                    alt={form.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Sparkles size={18} className="text-av-accent" />
                )}
              </div>

              <div className="flex-1 min-w-[200px] space-y-2">
                <input
                  type="url"
                  placeholder="https://... or upload an image"
                  value={form.avatarUrl || ''}
                  disabled={!canManage}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      avatarUrl: e.target.value.trim() ? e.target.value : null,
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-av-accent disabled:opacity-60"
                />
                {canManage && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-av-raised border border-pb-border text-xs text-av-ivory hover:border-av-accent/50 transition-colors disabled:opacity-50"
                    >
                      <Upload size={12} /> {uploading ? 'Uploading...' : 'Upload Image'}
                    </button>
                    {form.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, avatarUrl: null }))}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-av-raised border border-pb-border text-xs text-av-mist hover:text-rose-300 transition-colors"
                      >
                        <Trash2 size={12} /> Use Default Icon
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Welcome Message */}
          <div>
            <label className="block text-xs text-av-mist mb-1.5" htmlFor="chatbot-welcome">
              Default Welcome Message
            </label>
            <textarea
              id="chatbot-welcome"
              rows={2}
              value={form.welcomeMessage}
              disabled={!canManage}
              maxLength={500}
              onChange={(e) => setForm((prev) => ({ ...prev, welcomeMessage: e.target.value }))}
              className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs leading-relaxed text-av-ivory focus:outline-none focus:border-av-accent disabled:opacity-60 resize-none"
              required
            />
          </div>

          {/* AI Provider & Governance */}
          <div className="pt-3 border-t border-pb-border space-y-4">
            <div className="text-xs uppercase tracking-wider text-av-graphite">
              AI Provider, System Prompt & Guardrails
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-av-mist mb-1.5" htmlFor="ai-provider">
                  AI Provider
                </label>
                <select
                  id="ai-provider"
                  value={form.aiProvider}
                  disabled={!canManage}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      aiProvider: e.target.value as ChatbotSettings['aiProvider'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory focus:outline-none focus:border-av-accent"
                >
                  <option value="auto">Auto (LLM if key set, else Deterministic)</option>
                  <option value="deterministic">Deterministic Catalogue Engine Only</option>
                  <option value="openai">OpenAI (OPENAI_API_KEY)</option>
                  <option value="anthropic">Anthropic (ANTHROPIC_API_KEY)</option>
                  <option value="gemini">Google Gemini (GEMINI_API_KEY)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-av-mist mb-1.5" htmlFor="model-name">
                  Model Name
                </label>
                <input
                  id="model-name"
                  type="text"
                  value={form.modelName}
                  disabled={!canManage}
                  onChange={(e) => setForm((prev) => ({ ...prev, modelName: e.target.value }))}
                  className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory focus:outline-none focus:border-av-accent"
                />
              </div>

              <div>
                <label className="block text-xs text-av-mist mb-1.5" htmlFor="prompt-version">
                  Prompt Version
                </label>
                <input
                  id="prompt-version"
                  type="text"
                  value={form.systemPromptVersion}
                  disabled={!canManage}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, systemPromptVersion: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory focus:outline-none focus:border-av-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-av-mist mb-1.5" htmlFor="system-prompt">
                System Prompt
              </label>
              <textarea
                id="system-prompt"
                rows={3}
                value={form.systemPrompt}
                disabled={!canManage}
                onChange={(e) => setForm((prev) => ({ ...prev, systemPrompt: e.target.value }))}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs leading-relaxed text-av-ivory focus:outline-none focus:border-av-accent resize-none"
              />
            </div>

            <div>
              <label className="block text-xs text-av-mist mb-1.5" htmlFor="approved-domains">
                Approved External Research Domains (comma-separated)
              </label>
              <textarea
                id="approved-domains"
                rows={2}
                value={domainsText}
                disabled={!canManage}
                onChange={(e) => setDomainsText(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory focus:outline-none focus:border-av-accent resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-av-mist mb-1.5" htmlFor="rate-limit">
                  Rate Limit (req/min)
                </label>
                <input
                  id="rate-limit"
                  type="number"
                  min={5}
                  max={120}
                  value={form.rateLimitPerMinute}
                  disabled={!canManage}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, rateLimitPerMinute: Number(e.target.value) || 30 }))
                  }
                  className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory focus:outline-none focus:border-av-accent"
                />
              </div>

              <div>
                <label className="block text-xs text-av-mist mb-1.5" htmlFor="retention-days">
                  Telemetry Retention (days)
                </label>
                <input
                  id="retention-days"
                  type="number"
                  min={1}
                  max={365}
                  value={form.retentionDays}
                  disabled={!canManage}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, retentionDays: Number(e.target.value) || 30 }))
                  }
                  className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory focus:outline-none focus:border-av-accent"
                />
              </div>

              <div>
                <label className="block text-xs text-av-mist mb-1.5" htmlFor="escalation-email">
                  Escalation Email
                </label>
                <input
                  id="escalation-email"
                  type="email"
                  value={form.escalationEmail}
                  disabled={!canManage}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, escalationEmail: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory focus:outline-none focus:border-av-accent"
                />
              </div>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`flex items-center gap-2 p-3 rounded text-xs border ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              }`}
            >
              {statusMessage.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {canManage ? (
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-av-accent text-av-abyss font-medium text-xs uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          ) : (
            <p className="text-xs text-av-graphite">
              Read-only mode — <code className="text-av-mist">settings:manage</code> permission required to save changes.
            </p>
          )}
        </form>

        {/* Live Preview & Security Events */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-lg bg-av-panel border border-pb-border p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-av-graphite">Live Storefront Preview</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider ${
                  form.enabled
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-av-raised text-av-graphite border border-pb-border'
                }`}
              >
                {form.enabled ? 'Active' : 'Disabled'}
              </span>
            </div>

            <div className="rounded-lg bg-av-canvas border border-pb-border overflow-hidden">
              <div className="px-3.5 py-3 border-b border-pb-border flex items-center gap-2.5 bg-av-abyss/60">
                <div className="relative w-9 h-9 rounded-full bg-av-accent/15 border border-av-accent/40 flex items-center justify-center overflow-hidden shrink-0">
                  {form.avatarUrl ? (
                    <img src={form.avatarUrl} alt={form.name} className="w-full h-full object-cover" />
                  ) : (
                    <Sparkles size={15} className="text-av-accent" />
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-av-canvas" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-av-ivory truncate">{form.name || 'Sam'}</span>
                    <span className="px-1.5 py-0.5 rounded bg-av-raised border border-pb-border text-[9px] uppercase tracking-wider text-av-accent">
                      AI Assistant
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-av-mist/80">
                    <Compass size={10} className="text-av-accent" />
                    <span>On: Peak Enduro Carbon Pro 29</span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 space-y-3">
                <div className="rounded-lg rounded-bl-none bg-av-raised border border-pb-border p-3 text-xs leading-relaxed text-av-mist">
                  {form.welcomeMessage}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <div className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-av-canvas border border-av-accent/45 text-av-ivory text-xs uppercase tracking-wider">
                {form.avatarUrl ? (
                  <img src={form.avatarUrl} alt={form.name} className="w-5 h-5 rounded-full object-cover" />
                ) : (
                  <MessageCircle size={15} className="text-av-accent" />
                )}
                <span>{form.launcherLabel || `Ask ${form.name || 'Sam'}`}</span>
              </div>
            </div>
          </div>

          {/* Recent AI Security Events */}
          <div className="rounded-lg bg-av-panel border border-pb-border p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-av-graphite">
              <ShieldAlert size={14} className="text-av-accent" />
              <span>Recent AI Security & Guardrail Events</span>
            </div>
            {metrics && metrics.recentSecurityEvents.length > 0 ? (
              <div className="space-y-2">
                {metrics.recentSecurityEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2.5 rounded bg-av-canvas border border-pb-border text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-av-ivory">{ev.event_type}</span>
                      <span className="text-[10px] uppercase tracking-wider text-av-accent">
                        {ev.severity}
                      </span>
                    </div>
                    <p className="text-[11px] text-av-graphite">{ev.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-av-graphite py-2">
                <Activity size={13} />
                <span>No guardrail or injection events recorded yet.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
