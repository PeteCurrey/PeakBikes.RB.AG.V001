'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Megaphone, Plus, CheckCircle2, AlertCircle, X } from 'lucide-react'

export function MarketingManager({
  initialCampaigns,
  canWrite,
  isDbReady,
}: {
  initialCampaigns: any[]
  canWrite: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [channel, setChannel] = useState('onsite')
  const [status, setStatus] = useState('draft')
  const [budgetGbp, setBudgetGbp] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/admin/marketing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'campaign',
        slug,
        name,
        channel,
        status,
        budgetGbp: budgetGbp ? Number(budgetGbp) : null,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      }),
    })
    const data = await res.json()
    if (res.ok && data.ok) {
      setModalOpen(false)
      setName('')
      setSlug('')
      setFeedback({ ok: true, text: `Campaign "${data.campaign.name}" saved.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Failed to save campaign.' })
    }
  }

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
            <Megaphone size={18} />
          </div>
          <div>
            <h1 className="text-xl text-ink tracking-tight">Marketing & Campaigns</h1>
            <p className="text-xs text-muted">
              Create, schedule, pause, and track omnichannel campaigns
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand text-white text-xs font-normal"
          >
            <Plus size={14} /> Create Campaign
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded border text-xs flex items-center gap-2 ${
            feedback.ok
              ? 'bg-success/10 border-success/30 text-success'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-5 text-xs text-body">
            Awaiting Supabase migration <code className="text-ink">202612210009_crm_protection_cms_seo_marketing.sql</code>.
          </div>
        ) : initialCampaigns.length === 0 ? (
          <div className="p-5 text-xs text-muted">No marketing campaigns created yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
              <tr>
                <th className="px-4 py-2.5">Campaign</th>
                <th className="px-4 py-2.5">Channel</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Budget</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {initialCampaigns.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-2.5 text-ink">{c.name}</td>
                  <td className="px-4 py-2.5 uppercase text-body">{c.channel}</td>
                  <td className="px-4 py-2.5 capitalize text-brand">{c.status}</td>
                  <td className="px-4 py-2.5 text-right text-ink">
                    {c.budget_gbp ? `£${Number(c.budget_gbp).toFixed(2)}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-md bg-surface border border-line rounded-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm text-ink">Create / Schedule Campaign</h2>
              <button onClick={() => setModalOpen(false)} className="text-body">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder="Campaign Name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
                }}
                className="w-full px-3 py-2 rounded bg-page border border-line text-ink"
              />
              <input
                type="text"
                required
                placeholder="Slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line font-mono text-ink"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="px-2 py-2 rounded bg-page border border-line text-ink"
                >
                  <option value="onsite">Onsite</option>
                  <option value="email">Email</option>
                  <option value="social">Social</option>
                  <option value="ppc">PPC</option>
                  <option value="affiliate">Affiliate</option>
                </select>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="px-2 py-2 rounded bg-page border border-line text-ink"
                >
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Budget £"
                  value={budgetGbp}
                  onChange={(e) => setBudgetGbp(e.target.value)}
                  className="px-2 py-2 rounded bg-page border border-line text-ink"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="px-2 py-1.5 rounded bg-page border border-line text-ink"
                />
                <input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className="px-2 py-1.5 rounded bg-page border border-line text-ink"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-page border border-line text-body"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-brand text-white font-normal"
                >
                  Save Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
