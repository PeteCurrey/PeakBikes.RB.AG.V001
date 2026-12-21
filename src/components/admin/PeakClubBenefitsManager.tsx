'use client'

import React, { useEffect, useState } from 'react'
import { ShieldAlert, Sliders } from 'lucide-react'

interface BenefitsState {
  entitlements: Array<{ key: string; name: string; description: string; is_feature_enabled: boolean }>
  pricingRules: any[]
  deliveryPolicies: any[]
  slaConfigs: any[]
  usageStats: {
    totalDiscountGbp: number
    totalShippingSubsidyGbp: number
    priorityTicketsCount: number
    totalUsages: number
  }
}

export function PeakClubBenefitsManager() {
  const [data, setData] = useState<BenefitsState | null>(null)
  const [loading, setLoading] = useState(true)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const load = async () => {
    const res = await fetch('/api/admin/peak-club/benefits')
    const json = await res.json()
    if (res.ok && json.ok) {
      setData(json)
    } else {
      setErrorMsg(json.error || 'Unable to load benefits configuration.')
    }
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    fetch('/api/admin/peak-club/benefits')
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return
        if (ok && json.ok) {
          setData(json)
        } else {
          setErrorMsg(json.error || 'Unable to load benefits configuration.')
        }
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setErrorMsg('Unable to load benefits configuration.')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const mutate = async (payload: Record<string, unknown>, label: string) => {
    setErrorMsg(null)
    setStatusMsg(null)
    const res = await fetch('/api/admin/peak-club/benefits', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = await res.json()
    if (!res.ok) {
      setErrorMsg(json.error || `Failed to update ${label}.`)
      return
    }
    setStatusMsg(`${label} saved and audit-logged.`)
    await load()
  }

  if (loading) {
    return (
      <section className="bg-av-panel border border-pb-border rounded-sm p-6 text-xs text-av-mist">
        Loading Peak Club Plus commercial benefits configuration...
      </section>
    )
  }

  if (!data) {
    return (
      <section className="bg-av-panel border border-pb-border rounded-sm p-6 text-xs text-red-400">
        {errorMsg || 'Benefits configuration unavailable.'}
      </section>
    )
  }

  const rule = data.pricingRules[0]
  const policy = data.deliveryPolicies[0]
  const plusSla = data.slaConfigs.find((s) => s.membership_tier === 'plus')

  return (
    <section className="bg-av-panel border border-pb-border rounded-sm p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pb-border pb-4">
        <div className="flex items-center gap-2">
          <Sliders size={16} className="text-av-accent" />
          <h2 className="text-sm uppercase tracking-[0.16em] text-av-ivory">
            Peak Club Plus Commercial Benefits &amp; Guardrails
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] border border-amber-500/40 bg-amber-500/10 text-amber-300 rounded-sm">
          <ShieldAlert size={12} />
          <span>CD007A Stripe Test-Mode Gate Blocked · Defaults Inactive</span>
        </span>
      </div>

      {statusMsg && <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-sm text-xs text-emerald-300">{statusMsg}</div>}
      {errorMsg && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-sm text-xs text-red-300">{errorMsg}</div>}

      {/* Usage & Cost Reporting */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-av-obsidian/60 border border-pb-border rounded-sm">
          <div className="text-[11px] uppercase tracking-[0.12em] text-av-graphite">Member Discounts</div>
          <div className="text-xl font-light text-av-ivory mt-1">£{data.usageStats.totalDiscountGbp.toFixed(2)}</div>
        </div>
        <div className="p-4 bg-av-obsidian/60 border border-pb-border rounded-sm">
          <div className="text-[11px] uppercase tracking-[0.12em] text-av-graphite">Delivery Subsidies</div>
          <div className="text-xl font-light text-av-ivory mt-1">£{data.usageStats.totalShippingSubsidyGbp.toFixed(2)}</div>
        </div>
        <div className="p-4 bg-av-obsidian/60 border border-pb-border rounded-sm">
          <div className="text-[11px] uppercase tracking-[0.12em] text-av-graphite">Priority Tickets</div>
          <div className="text-xl font-light text-av-ivory mt-1">{data.usageStats.priorityTicketsCount}</div>
        </div>
        <div className="p-4 bg-av-obsidian/60 border border-pb-border rounded-sm">
          <div className="text-[11px] uppercase tracking-[0.12em] text-av-graphite">Total Benefit Usages</div>
          <div className="text-xl font-light text-av-ivory mt-1">{data.usageStats.totalUsages}</div>
        </div>
      </div>

      {/* Entitlement Feature Flags */}
      <div className="space-y-3">
        <h3 className="text-xs uppercase tracking-[0.14em] text-av-mist">Independent Benefit Entitlements</h3>
        <div className="grid md:grid-cols-3 gap-4">
          {data.entitlements.map((ent) => (
            <div key={ent.key} className="p-4 bg-av-obsidian/60 border border-pb-border rounded-sm flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-av-ivory">{ent.name}</div>
                <p className="text-[11px] text-av-mist mt-1">{ent.description}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  mutate(
                    {
                      action: 'toggle_entitlement',
                      key: ent.key,
                      isFeatureEnabled: !ent.is_feature_enabled,
                    },
                    ent.name
                  )
                }
                className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] border rounded-sm shrink-0 ${
                  ent.is_feature_enabled
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-pb-border text-av-graphite hover:text-av-ivory'
                }`}
              >
                {ent.is_feature_enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Configuration Summary Cards */}
      <div className="grid md:grid-cols-3 gap-4 text-xs">
        {rule && (
          <div className="p-4 bg-av-obsidian/60 border border-pb-border rounded-sm space-y-2">
            <div className="text-av-accent uppercase tracking-[0.12em] font-semibold">Member Pricing Rule</div>
            <div className="text-av-ivory">{rule.name}</div>
            <div className="text-av-mist">Discount: {Number(rule.discount_value)}% · Max £{rule.max_discount_gbp ?? '—'}</div>
            <div className="text-av-mist">Min Net Margin Floor: {Number(rule.min_margin_pct)}%</div>
            <div className="text-av-graphite">Status: {rule.is_active ? 'Active' : 'Inactive Draft'}</div>
          </div>
        )}
        {policy && (
          <div className="p-4 bg-av-obsidian/60 border border-pb-border rounded-sm space-y-2">
            <div className="text-av-accent uppercase tracking-[0.12em] font-semibold">Enhanced Delivery Policy</div>
            <div className="text-av-ivory">{policy.name}</div>
            <div className="text-av-mist">
              Threshold: £{Number(policy.plus_free_threshold_gbp).toFixed(2)} (Std £{Number(policy.standard_free_threshold_gbp).toFixed(2)})
            </div>
            <div className="text-av-mist">Max Subsidy: £{policy.max_subsidy_gbp ?? '—'}</div>
            <div className="text-av-graphite">Status: {policy.is_active ? 'Active' : 'Inactive Draft'}</div>
          </div>
        )}
        {plusSla && (
          <div className="p-4 bg-av-obsidian/60 border border-pb-border rounded-sm space-y-2">
            <div className="text-av-accent uppercase tracking-[0.12em] font-semibold">Priority Support SLA</div>
            <div className="text-av-ivory">Plus Tier Targets</div>
            <div className="text-av-mist">First Response: {plusSla.first_response_target_hours}h</div>
            <div className="text-av-mist">Resolution: {plusSla.resolution_target_hours}h</div>
            <div className="text-av-graphite">Status: {plusSla.is_active ? 'Active' : 'Inactive Draft'}</div>
          </div>
        )}
      </div>
    </section>
  )
}
