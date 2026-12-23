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
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-surface border border-line flex items-center justify-center text-brand">
            <FileText size={18} />
          </div>
          <div>
            <h1 className="text-xl text-ink tracking-tight">CMS Pages & Block Builder</h1>
            <p className="text-xs text-muted">
              Create, schedule, preview (desktop/mobile), publish, and restore revisions
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => openEditor(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand text-white text-xs font-normal"
          >
            <Plus size={14} /> New Page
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

      {!editing ? (
        <div className="rounded-lg bg-surface border border-line overflow-hidden">
          {!isDbReady ? (
            <div className="p-5 text-xs text-body">
              Awaiting Supabase migration <code className="text-ink">202612210008_cms_seo_redirects.sql</code>.
            </div>
          ) : pages.length === 0 ? (
            <div className="p-5 text-xs text-muted">
              No CMS pages yet. Click &ldquo;New Page&rdquo; to create your first page.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-4 py-2.5">Title</th>
                  <th className="px-4 py-2.5">Slug</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Revisions</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-sunken/40">
                    <td className="px-4 py-2.5 text-ink">{p.title}</td>
                    <td className="px-4 py-2.5 font-mono text-muted">/{p.slug}</td>
                    <td className="px-4 py-2.5 capitalize text-body">{p.page_type}</td>
                    <td className="px-4 py-2.5 text-body">{p.cms_page_revisions?.length ?? 0}</td>
                    <td className="px-4 py-2.5 capitalize text-brand">{p.status}</td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      <Link
                        href={`/admin/website/preview/${p.id}`}
                        className="px-2 py-1 rounded bg-page border border-line text-body hover:text-ink"
                      >
                        Preview
                      </Link>
                      <button
                        onClick={() => openEditor(p)}
                        className="px-2 py-1 rounded bg-page border border-line text-body hover:text-ink"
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
        <form onSubmit={handleSave} className="space-y-5 bg-surface border border-line rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-2.5 py-1 rounded bg-page border border-line text-xs text-body"
              >
                ← Back
              </button>
              <span className="text-sm text-ink">
                {editing.isNew ? 'Create CMS Page' : `Editing: ${editing.title}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode(previewMode === 'desktop' ? null : 'desktop')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-page border border-line text-xs text-body"
              >
                <Monitor size={13} /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(previewMode === 'mobile' ? null : 'mobile')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-page border border-line text-xs text-body"
              >
                <Smartphone size={13} /> Mobile
              </button>
              {editing.id && (
                <Link
                  href={`/admin/website/preview/${editing.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-page border border-line text-xs text-body"
                >
                  <Eye size={13} /> Full Preview
                </Link>
              )}
              {canWrite && (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-brand text-white text-xs font-normal"
                >
                  <Save size={13} /> {saving ? 'Saving...' : 'Save Page'}
                </button>
              )}
            </div>
          </div>

          {/* Live Desktop/Mobile Preview Frame */}
          {previewMode && (
            <div className="p-4 rounded bg-surface border border-line flex justify-center">
              <div
                className={`bg-page border border-line rounded p-6 space-y-4 ${
                  previewMode === 'mobile' ? 'w-[375px]' : 'w-full'
                }`}
              >
                <div className="text-xs uppercase tracking-widest text-brand">
                  {previewMode} Preview · {status}
                </div>
                <h2 className="text-2xl text-ink font-normal">{title || 'Untitled Page'}</h2>
                {excerpt && <p className="text-xs text-body">{excerpt}</p>}
                {blocks.map((b) => (
                  <div key={b.id} className="p-3 rounded bg-surface border border-line space-y-1">
                    <div className="text-xs font-mono text-muted">{b.type}</div>
                    {b.heading && <div className="text-sm text-ink">{b.heading}</div>}
                    {b.body && <div className="text-xs text-body">{b.body}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-body mb-1">Page Title</label>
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
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              />
            </div>
            <div>
              <label className="block text-xs text-body mb-1">URL Slug</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs font-mono text-ink"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-body mb-1">Type</label>
                <select
                  value={pageType}
                  onChange={(e) => setPageType(e.target.value)}
                  className="w-full px-2 py-2 rounded bg-page border border-line text-xs text-ink"
                >
                  {CMS_PAGE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-body mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-2 py-2 rounded bg-page border border-line text-xs text-ink"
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
              <label className="block text-xs text-body mb-1">Scheduled Publish At</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              />
            </div>
          )}

          {/* Reusable Content Blocks */}
          <div className="space-y-3 pt-3 border-t border-line">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm text-ink">Reusable Content Blocks ({blocks.length})</h3>
              <div className="flex flex-wrap gap-1.5">
                {CMS_BLOCK_TYPES.map((bt) => (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => addBlock(bt)}
                    className="px-2 py-1 rounded bg-page border border-line text-xs text-body hover:text-ink"
                  >
                    + {bt}
                  </button>
                ))}
              </div>
            </div>

            {blocks.map((b, idx) => (
              <div key={b.id} className="p-3 rounded bg-page border border-line space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-brand">{b.type}</span>
                  <button
                    type="button"
                    onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-700"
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
                    className="px-2.5 py-1.5 rounded bg-surface border border-line text-xs text-ink"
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
                    className="px-2.5 py-1.5 rounded bg-surface border border-line text-xs text-ink"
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
                  className="w-full p-2 rounded bg-surface border border-line text-xs text-ink"
                />
              </div>
            ))}
          </div>

          {/* Revision History */}
          {Array.isArray(editing.cms_page_revisions) && editing.cms_page_revisions.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2">
              <div className="flex items-center gap-2 text-xs text-ink">
                <History size={13} className="text-brand" />
                <span>Revision History</span>
              </div>
              <div className="space-y-1">
                {editing.cms_page_revisions.map((rev: any) => (
                  <div
                    key={rev.id}
                    className="flex items-center justify-between px-3 py-1.5 rounded bg-page border border-line text-xs"
                  >
                    <span className="text-body">
                      Rev #{rev.revision_number} · {rev.title}
                    </span>
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => handleRestoreRevision(rev.id)}
                        className="inline-flex items-center gap-1 text-brand hover:underline"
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
