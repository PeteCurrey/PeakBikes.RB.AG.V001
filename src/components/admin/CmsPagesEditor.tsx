'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  FileText,
  Plus,
  Save,
  Eye,
  Monitor,
  Smartphone,
  History,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { CMS_BLOCK_TYPES, CMS_PAGE_TYPES, CMS_STATUSES, type CmsBlockType } from '@/lib/admin/cms'

export function CmsPagesEditor({
  initialPages,
  canWrite,
  isDbReady,
}: {
  initialPages: any[]
  canWrite: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [pages] = useState(initialPages)
  const [editing, setEditing] = useState<any | null>(null)
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile' | null>(null)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [pageType, setPageType] = useState<string>('standard')
  const [status, setStatus] = useState<string>('draft')
  const [scheduledAt, setScheduledAt] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [heroImageUrl, setHeroImageUrl] = useState('')
  const [blocks, setBlocks] = useState<any[]>([])

  const openEditor = (page: any | null) => {
    setFeedback(null)
    setPreviewMode(null)
    if (!page) {
      setEditing({ isNew: true })
      setTitle('')
      setSlug('')
      setPageType('standard')
      setStatus('draft')
      setScheduledAt('')
      setExcerpt('')
      setHeroImageUrl('')
      setBlocks([])
    } else {
      setEditing(page)
      setTitle(page.title ?? '')
      setSlug(page.slug ?? '')
      setPageType(page.page_type ?? 'standard')
      setStatus(page.status ?? 'draft')
      setScheduledAt(page.scheduled_publish_at ? page.scheduled_publish_at.slice(0, 16) : '')
      setExcerpt(page.excerpt ?? '')
      setHeroImageUrl(page.hero_image_url ?? '')
      setBlocks(Array.isArray(page.blocks_json) ? page.blocks_json : [])
    }
  }

  const addBlock = (type: CmsBlockType) => {
    setBlocks((prev) => [
      ...prev,
      {
        id: `blk-${Date.now()}-${prev.length}`,
        type,
        heading: '',
        subheading: '',
        body: '',
        ctaText: '',
        ctaUrl: '',
      },
    ])
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)

    const res = await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editing?.id,
        slug,
        pageType,
        title,
        excerpt: excerpt || null,
        heroImageUrl: heroImageUrl || null,
        blocksJson: blocks,
        status,
        scheduledPublishAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      }),
    })
    const data = await res.json()
    setSaving(false)

    if (res.ok && data.ok) {
      setFeedback({ ok: true, text: `Saved "${title}" (${status}) with new revision.` })
      router.refresh()
    } else {
      setFeedback({ ok: false, text: data.error || 'Failed to save page.' })
    }
  }

  const handleRestoreRevision = async (revisionId: string) => {
    if (!editing?.id) return
    const res = await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'restore_revision',
        pageId: editing.id,
        revisionId,
      }),
    })
    if (res.ok) {
      setFeedback({ ok: true, text: 'Revision restored.' })
      router.refresh()
    }
  }

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-av-panel border border-pb-border flex items-center justify-center text-av-accent">
            <FileText size={18} />
          </div>
          <div>
            <h1 className="text-xl text-av-ivory tracking-tight">CMS Pages & Block Builder</h1>
            <p className="text-xs text-av-graphite">
              Create, schedule, preview (desktop/mobile), publish, and restore revisions
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => openEditor(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-av-accent text-av-abyss text-xs font-normal"
          >
            <Plus size={14} /> New Page
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded border text-xs flex items-center gap-2 ${
            feedback.ok
              ? 'bg-pb-success/10 border-pb-success/30 text-pb-success'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {!editing ? (
        <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
          {!isDbReady ? (
            <div className="p-5 text-xs text-av-mist">
              Awaiting Supabase migration <code className="text-av-ivory">202612210008_cms_seo_redirects.sql</code>.
            </div>
          ) : pages.length === 0 ? (
            <div className="p-5 text-xs text-av-graphite">
              No CMS pages yet. Click &ldquo;New Page&rdquo; to create your first page.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
                <tr>
                  <th className="px-4 py-2.5">Title</th>
                  <th className="px-4 py-2.5">Slug</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Revisions</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pb-border/60">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-av-raised/40">
                    <td className="px-4 py-2.5 text-av-ivory">{p.title}</td>
                    <td className="px-4 py-2.5 font-mono text-av-graphite">/{p.slug}</td>
                    <td className="px-4 py-2.5 capitalize text-av-mist">{p.page_type}</td>
                    <td className="px-4 py-2.5 text-av-mist">{p.cms_page_revisions?.length ?? 0}</td>
                    <td className="px-4 py-2.5 capitalize text-av-accent">{p.status}</td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      <Link
                        href={`/admin/website/preview/${p.id}`}
                        className="px-2 py-1 rounded bg-av-canvas border border-pb-border text-av-mist hover:text-av-ivory"
                      >
                        Preview
                      </Link>
                      <button
                        onClick={() => openEditor(p)}
                        className="px-2 py-1 rounded bg-av-canvas border border-pb-border text-av-mist hover:text-av-ivory"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-5 bg-av-panel border border-pb-border rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pb-border pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-2.5 py-1 rounded bg-av-canvas border border-pb-border text-xs text-av-mist"
              >
                ← Back
              </button>
              <span className="text-sm text-av-ivory">
                {editing.isNew ? 'Create CMS Page' : `Editing: ${editing.title}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode(previewMode === 'desktop' ? null : 'desktop')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-av-canvas border border-pb-border text-xs text-av-mist"
              >
                <Monitor size={13} /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(previewMode === 'mobile' ? null : 'mobile')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-av-canvas border border-pb-border text-xs text-av-mist"
              >
                <Smartphone size={13} /> Mobile
              </button>
              {editing.id && (
                <Link
                  href={`/admin/website/preview/${editing.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-av-canvas border border-pb-border text-xs text-av-mist"
                >
                  <Eye size={13} /> Full Preview
                </Link>
              )}
              {canWrite && (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-av-accent text-av-abyss text-xs font-normal"
                >
                  <Save size={13} /> {saving ? 'Saving...' : 'Save Page'}
                </button>
              )}
            </div>
          </div>

          {/* Live Desktop/Mobile Preview Frame */}
          {previewMode && (
            <div className="p-4 rounded bg-av-abyss border border-pb-border flex justify-center">
              <div
                className={`bg-av-canvas border border-pb-border rounded p-6 space-y-4 ${
                  previewMode === 'mobile' ? 'w-[375px]' : 'w-full'
                }`}
              >
                <div className="text-[10px] uppercase tracking-widest text-av-accent">
                  {previewMode} Preview · {status}
                </div>
                <h2 className="text-2xl text-av-ivory font-light">{title || 'Untitled Page'}</h2>
                {excerpt && <p className="text-xs text-av-mist">{excerpt}</p>}
                {blocks.map((b) => (
                  <div key={b.id} className="p-3 rounded bg-av-panel border border-pb-border space-y-1">
                    <div className="text-[10px] font-mono text-av-graphite">{b.type}</div>
                    {b.heading && <div className="text-sm text-av-ivory">{b.heading}</div>}
                    {b.body && <div className="text-xs text-av-mist">{b.body}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-av-mist mb-1">Page Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  if (editing.isNew) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '')
                    )
                  }
                }}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
              />
            </div>
            <div>
              <label className="block text-xs text-av-mist mb-1">URL Slug</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs font-mono text-av-ivory"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-av-mist mb-1">Type</label>
                <select
                  value={pageType}
                  onChange={(e) => setPageType(e.target.value)}
                  className="w-full px-2 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
                >
                  {CMS_PAGE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-av-mist mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-2 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
                >
                  {CMS_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {status === 'scheduled' && (
            <div className="max-w-xs">
              <label className="block text-xs text-av-mist mb-1">Scheduled Publish At</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
              />
            </div>
          )}

          {/* Reusable Content Blocks */}
          <div className="space-y-3 pt-3 border-t border-pb-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm text-av-ivory">Reusable Content Blocks ({blocks.length})</h3>
              <div className="flex flex-wrap gap-1.5">
                {CMS_BLOCK_TYPES.map((bt) => (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => addBlock(bt)}
                    className="px-2 py-1 rounded bg-av-canvas border border-pb-border text-[11px] text-av-mist hover:text-av-ivory"
                  >
                    + {bt}
                  </button>
                ))}
              </div>
            </div>

            {blocks.map((b, idx) => (
              <div key={b.id} className="p-3 rounded bg-av-canvas border border-pb-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-av-accent">{b.type}</span>
                  <button
                    type="button"
                    onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-300"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Block Heading"
                    value={b.heading ?? ''}
                    onChange={(e) =>
                      setBlocks((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, heading: e.target.value } : row))
                      )
                    }
                    className="px-2.5 py-1.5 rounded bg-av-panel border border-pb-border text-xs text-av-ivory"
                  />
                  <input
                    type="text"
                    placeholder="CTA URL (internal link e.g. /bikes/electric)"
                    value={b.ctaUrl ?? ''}
                    onChange={(e) =>
                      setBlocks((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, ctaUrl: e.target.value } : row))
                      )
                    }
                    className="px-2.5 py-1.5 rounded bg-av-panel border border-pb-border text-xs text-av-ivory"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Block Body / Content"
                  value={b.body ?? ''}
                  onChange={(e) =>
                    setBlocks((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, body: e.target.value } : row))
                    )
                  }
                  className="w-full p-2 rounded bg-av-panel border border-pb-border text-xs text-av-ivory"
                />
              </div>
            ))}
          </div>

          {/* Revision History */}
          {Array.isArray(editing.cms_page_revisions) && editing.cms_page_revisions.length > 0 && (
            <div className="pt-3 border-t border-pb-border space-y-2">
              <div className="flex items-center gap-2 text-xs text-av-ivory">
                <History size={13} className="text-av-accent" />
                <span>Revision History</span>
              </div>
              <div className="space-y-1">
                {editing.cms_page_revisions.map((rev: any) => (
                  <div
                    key={rev.id}
                    className="flex items-center justify-between px-3 py-1.5 rounded bg-av-canvas border border-pb-border text-xs"
                  >
                    <span className="text-av-mist">
                      Rev #{rev.revision_number} · {rev.title}
                    </span>
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => handleRestoreRevision(rev.id)}
                        className="inline-flex items-center gap-1 text-av-accent hover:underline"
                      >
                        <RotateCcw size={11} /> Restore
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  )
}
