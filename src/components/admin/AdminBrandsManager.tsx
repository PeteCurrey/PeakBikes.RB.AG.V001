'use client'

import React, { useState } from 'react'
import { CheckCircle2, Edit3, ExternalLink, Save, X } from 'lucide-react'

interface AdminBrandRow {
  id: string
  slug: string
  name: string
  brand_kind?: 'manufacturer' | 'house' | 'flagship'
  tagline?: string | null
  description?: string | null
  logo_url?: string | null
  hero_image_url?: string | null
  hero_alt?: string | null
  website_url?: string | null
  brand_palette?: Record<string, string>
  visual_theme?: 'light' | 'dark' | 'editorial'
  priority_tier?: 'P1' | 'P2' | 'P3'
  disciplines?: string[]
  editorial_content?: Record<string, any>
  faqs?: { question: string; answer: string }[]
  publication_status?: 'draft' | 'published' | 'archived'
  is_indexed?: boolean
  sort_order?: number
  is_active?: boolean
}

interface AdminSeoRow {
  entity_id: string
  meta_title?: string | null
  meta_description?: string | null
}

export function AdminBrandsManager({
  initialBrands,
  initialSeo,
  canWrite,
}: {
  initialBrands: AdminBrandRow[]
  initialSeo: AdminSeoRow[]
  canWrite: boolean
}) {
  const [brands, setBrands] = useState<AdminBrandRow[]>(initialBrands)
  const [selected, setSelected] = useState<AdminBrandRow | null>(null)
  const [seoTitle, setSeoTitle] = useState('')
  const [seoDescription, setSeoDescription] = useState('')
  const [summary, setSummary] = useState('')
  const [buyingGuidance, setBuyingGuidance] = useState('')
  const [faqJson, setFaqJson] = useState('[]')
  const [accentHex, setAccentHex] = useState('#4A6B4E')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const openEditor = (brand: AdminBrandRow) => {
    const seo = initialSeo.find((s) => s.entity_id === brand.id)
    setSelected({ ...brand })
    setSeoTitle(seo?.meta_title || '')
    setSeoDescription(seo?.meta_description || '')
    setSummary(brand.editorial_content?.summary || brand.description || '')
    setBuyingGuidance(brand.editorial_content?.buyingGuidance || '')
    setFaqJson(JSON.stringify(brand.faqs || [], null, 2))
    setAccentHex(brand.brand_palette?.accent || '#4A6B4E')
    setMessage(null)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selected) return
    setSaving(true)
    setMessage(null)

    let parsedFaqs: { question: string; answer: string }[] = []
    try {
      parsedFaqs = JSON.parse(faqJson || '[]')
      if (!Array.isArray(parsedFaqs)) throw new Error('FAQs must be a JSON array.')
    } catch (err) {
      setSaving(false)
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Invalid FAQ JSON.' })
      return
    }

    try {
      const res = await fetch('/api/admin/brands', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selected.id,
          slug: selected.slug,
          name: selected.name,
          brand_kind: selected.brand_kind || 'manufacturer',
          tagline: selected.tagline || null,
          description: selected.description || null,
          logo_url: selected.logo_url || null,
          hero_image_url: selected.hero_image_url || null,
          hero_alt: selected.hero_alt || null,
          website_url: selected.website_url || null,
          brand_palette: { ...(selected.brand_palette || {}), accent: accentHex },
          visual_theme: selected.visual_theme || 'light',
          priority_tier: selected.priority_tier || 'P3',
          disciplines: selected.disciplines || [],
          editorial_content: {
            ...(selected.editorial_content || {}),
            summary,
            buyingGuidance,
          },
          faqs: parsedFaqs,
          publication_status: selected.publication_status || 'draft',
          is_indexed: Boolean(selected.is_indexed),
          sort_order: selected.sort_order ?? 0,
          is_active: selected.is_active !== false,
          seo: {
            meta_title: seoTitle || null,
            meta_description: seoDescription || null,
          },
        }),
      })
      const data = await res.json()
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Failed to save brand.')
      }
      setBrands((prev) => prev.map((b) => (b.id === data.brand.id ? data.brand : b)))
      setSelected(data.brand)
      setMessage({ type: 'ok', text: 'Brand saved and audit-logged.' })
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg bg-av-panel border border-pb-border overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
            <tr>
              <th className="px-4 py-2.5">Brand</th>
              <th className="px-4 py-2.5">Slug</th>
              <th className="px-4 py-2.5">Kind / Tier</th>
              <th className="px-4 py-2.5">Publication</th>
              <th className="px-4 py-2.5">Indexing</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-pb-border/60">
            {brands.map((b) => (
              <tr key={b.id} className="hover:bg-av-raised/40">
                <td className="px-4 py-2.5 text-av-ivory font-medium">{b.name}</td>
                <td className="px-4 py-2.5 font-mono text-av-graphite">/brands/{b.slug}</td>
                <td className="px-4 py-2.5 text-av-mist">
                  {b.brand_kind || 'manufacturer'} · {b.priority_tier || 'P3'}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={
                      b.publication_status === 'published' ? 'text-pb-success' : 'text-amber-300'
                    }
                  >
                    {b.publication_status || 'draft'}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-av-mist">
                  {b.is_indexed ? 'Indexable' : 'Noindex'}
                </td>
                <td className="px-4 py-2.5 text-right space-x-2">
                  <a
                    href={`/brands/${b.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-av-graphite hover:text-av-ivory"
                  >
                    <ExternalLink size={12} /> Preview
                  </a>
                  {canWrite && (
                    <button
                      type="button"
                      onClick={() => openEditor(b)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-av-raised border border-pb-border text-av-ivory hover:border-av-accent"
                    >
                      <Edit3 size={12} /> Edit
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <form
          onSubmit={handleSave}
          className="p-6 rounded-lg bg-av-panel border border-pb-border space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-pb-border pb-3">
            <div>
              <h2 className="text-base text-av-ivory font-medium">Edit Brand: {selected.name}</h2>
              <p className="text-av-graphite">UUID: {selected.id}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="p-1.5 rounded text-av-graphite hover:text-av-ivory"
            >
              <X size={16} />
            </button>
          </div>

          {message && (
            <div
              className={`p-3 rounded border flex items-center gap-2 ${
                message.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              }`}
            >
              <CheckCircle2 size={14} />
              <span>{message.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1">
              <span className="text-av-mist">Name</span>
              <input
                value={selected.name}
                onChange={(e) => setSelected({ ...selected, name: e.target.value })}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              />
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">Slug (Changing requires 301 redirect)</span>
              <input
                value={selected.slug}
                onChange={(e) => setSelected({ ...selected, slug: e.target.value })}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">Tagline</span>
              <input
                value={selected.tagline || ''}
                onChange={(e) => setSelected({ ...selected, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              />
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">Visual Theme</span>
              <select
                value={selected.visual_theme || 'light'}
                onChange={(e) => setSelected({ ...selected, visual_theme: e.target.value as any })}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="editorial">Editorial</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">Accent Hex</span>
              <input
                value={accentHex}
                onChange={(e) => setAccentHex(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">Publication Status</span>
              <select
                value={selected.publication_status || 'draft'}
                onChange={(e) =>
                  setSelected({ ...selected, publication_status: e.target.value as any })
                }
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-av-mist">Logo URL</span>
              <input
                value={selected.logo_url || ''}
                onChange={(e) => setSelected({ ...selected, logo_url: e.target.value })}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              />
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">Hero Image URL</span>
              <input
                value={selected.hero_image_url || ''}
                onChange={(e) => setSelected({ ...selected, hero_image_url: e.target.value })}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              />
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">SEO Title</span>
              <input
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              />
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">SEO Description</span>
              <input
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-av-mist">Editorial Summary</span>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              />
            </label>
            <label className="space-y-1">
              <span className="text-av-mist">Buying Guidance</span>
              <textarea
                rows={3}
                value={buyingGuidance}
                onChange={(e) => setBuyingGuidance(e.target.value)}
                className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-av-mist">FAQs (JSON array of question/answer objects)</span>
            <textarea
              rows={3}
              value={faqJson}
              onChange={(e) => setFaqJson(e.target.value)}
              className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-av-ivory font-mono"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-av-ivory">
            <input
              type="checkbox"
              checked={Boolean(selected.is_indexed)}
              onChange={(e) => setSelected({ ...selected, is_indexed: e.target.checked })}
            />
            <span>Eligible for search indexing (requires publication_status = published)</span>
          </label>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-av-accent text-av-abyss font-semibold hover:opacity-90 disabled:opacity-50"
            >
              <Save size={14} /> {saving ? 'Saving…' : 'Save Brand'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
