'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Layout,
  FileText,
  FolderTree,
  Image as ImageIcon,
  Bike,
  Sparkles,
  Send,
  SearchCheck,
  ScrollText,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  Monitor,
  Smartphone,
  Save,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Upload,
} from 'lucide-react'
import {
  BLOCK_TYPE_LABELS,
  MERCHANDISING_BLOCK_TYPES,
  type MerchandisingBlock,
  type MerchandisingBlockType,
} from '@/lib/admin/merchandising'
import type { MerchandisingStudioPayload } from '@/lib/admin/merchandising-loader'

export type StudioTab =
  | 'overview'
  | 'pages'
  | 'categories'
  | 'media'
  | 'products'
  | 'collections'
  | 'publishing'
  | 'seo'
  | 'revisions'

const TABS: { id: StudioTab; label: string; href: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'overview', label: 'Overview', href: '/admin/merchandising', icon: Layout },
  { id: 'pages', label: 'Storefront Pages', href: '/admin/merchandising/pages', icon: FileText },
  { id: 'categories', label: 'Category Experiences', href: '/admin/merchandising/categories', icon: FolderTree },
  { id: 'media', label: 'Visual Media Library', href: '/admin/merchandising/media', icon: ImageIcon },
  { id: 'products', label: 'Product Merchandising', href: '/admin/merchandising/products', icon: Bike },
  { id: 'collections', label: 'Collections & Campaigns', href: '/admin/merchandising/collections', icon: Sparkles },
  { id: 'publishing', label: 'Publishing & Scheduling', href: '/admin/merchandising/publishing', icon: Send },
  { id: 'seo', label: 'SEO & Social Metadata', href: '/admin/merchandising/seo', icon: SearchCheck },
  { id: 'revisions', label: 'Revision History', href: '/admin/merchandising/revisions', icon: ScrollText },
]

export function MerchandisingStudioClient({
  activeTab,
  data,
}: {
  activeTab: StudioTab
  data: MerchandisingStudioPayload
}) {
  const router = useRouter()
  const [pages, setPages] = useState(data.pages)
  const [selectedSlug, setSelectedSlug] = useState<string>(
    activeTab === 'categories' ? 'bikes-mountain' : data.pages[0]?.slug || 'bikes'
  )
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile' | null>(null)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const currentPage = pages.find((p) => p.slug === selectedSlug) ?? pages[0]
  const [title, setTitle] = useState(currentPage?.title ?? '')
  const [heroImageUrl, setHeroImageUrl] = useState(currentPage?.hero_image_url ?? '')
  const [mobileHeroImageUrl, setMobileHeroImageUrl] = useState(currentPage?.mobile_hero_image_url ?? '')
  const [heroFocalPoint, setHeroFocalPoint] = useState(currentPage?.hero_focal_point ?? 'center center')
  const [heroOverlay, setHeroOverlay] = useState(currentPage?.hero_overlay ?? 'dark-gradient')
  const [status, setStatus] = useState(currentPage?.status ?? 'draft')
  const [scheduledAt, setScheduledAt] = useState(
    currentPage?.scheduled_publish_at ? String(currentPage.scheduled_publish_at).slice(0, 16) : ''
  )
  const [blocks, setBlocks] = useState<MerchandisingBlock[]>(
    Array.isArray(currentPage?.blocks_json) ? currentPage.blocks_json : []
  )
  const [changeSummary, setChangeSummary] = useState('')

  // Media Library state
  const [mediaAssets, setMediaAssets] = useState(data.mediaAssets)
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all')
  const [mediaSearch, setMediaSearch] = useState('')
  const [mediaAlt, setMediaAlt] = useState('')
  const [mediaTitle, setMediaTitle] = useState('')

  // Product Merchandising state
  const [featuredSlugs, setFeaturedSlugs] = useState<string[]>(data.merchandisingConfig.featuredProductSlugs)
  const [newArrivalSlugs, setNewArrivalSlugs] = useState<string[]>(data.merchandisingConfig.newArrivalSlugs)
  const [featuredBrandSlugs, setFeaturedBrandSlugs] = useState<string[]>(data.merchandisingConfig.featuredBrandSlugs)

  // Collections state
  const [collections, setCollections] = useState(data.collections)
  const [colSlug, setColSlug] = useState('new-season-2027')
  const [colInternalName, setColInternalName] = useState('New Season 2027')
  const [colPublicTitle, setColPublicTitle] = useState('New Season 2027')
  const [colDescription, setColDescription] = useState('')
  const [colHeroUrl, setColHeroUrl] = useState('/peak-bikes-hero.png')
  const [colStatus, setColStatus] = useState<'draft' | 'in_review' | 'scheduled' | 'published' | 'archived'>('draft')
  const [colProductSlugs, setColProductSlugs] = useState<string[]>(['enduro-carbon-pro-29'])

  // SEO state
  const [seoEntityId, setSeoEntityId] = useState('bikes')
  const [seoTitle, setSeoTitle] = useState('')
  const [seoDesc, setSeoDesc] = useState('')
  const [seoCanonical, setSeoCanonical] = useState('/bikes')
  const [seoOgImage, setSeoOgImage] = useState('/peak-bikes-hero.png')

  const selectPageForEdit = (slug: string) => {
    setSelectedSlug(slug)
    const found = pages.find((p) => p.slug === slug)
    if (found) {
      setTitle(found.title ?? '')
      setHeroImageUrl(found.hero_image_url ?? '')
      setMobileHeroImageUrl(found.mobile_hero_image_url ?? '')
      setHeroFocalPoint(found.hero_focal_point ?? 'center center')
      setHeroOverlay(found.hero_overlay ?? 'dark-gradient')
      setStatus(found.status ?? 'draft')
      setScheduledAt(found.scheduled_publish_at ? String(found.scheduled_publish_at).slice(0, 16) : '')
      setBlocks(Array.isArray(found.blocks_json) ? found.blocks_json : [])
      setChangeSummary('')
      setFeedback(null)
    }
  }

  const addBlock = (type: MerchandisingBlockType) => {
    setBlocks((prev) => [
      ...prev,
      {
        id: `blk-${Date.now()}-${prev.length}`,
        type,
        visible: true,
        eyebrow: '',
        heading: BLOCK_TYPE_LABELS[type].label,
        subheading: '',
        body: '',
        focalPoint: 'center center',
        textAlignment: 'left',
        overlayTreatment: 'dark-gradient',
        backgroundTreatment: 'canvas',
        ctaText: '',
        ctaUrl: '',
        productSlugs: [],
      },
    ])
  }

  const moveBlock = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= blocks.length) return
    setBlocks((prev) => {
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  const savePage = async (overrideStatus?: string) => {
    setSaving(true)
    setFeedback(null)
    try {
      const targetStatus = overrideStatus ?? status
      const res = await fetch('/api/admin/merchandising/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentPage?.id && !String(currentPage.id).startsWith('default-') ? currentPage.id : undefined,
          slug: selectedSlug,
          routePath: currentPage?.route_path ?? `/bikes/${selectedSlug}`,
          pageType: currentPage?.page_type ?? 'landing',
          title,
          heroImageUrl: heroImageUrl || null,
          mobileHeroImageUrl: mobileHeroImageUrl || null,
          heroFocalPoint,
          heroOverlay,
          blocksJson: blocks,
          status: targetStatus,
          scheduledPublishAt: targetStatus === 'scheduled' && scheduledAt ? new Date(scheduledAt).toISOString() : null,
          changeSummary: changeSummary || `Updated ${selectedSlug} (${targetStatus})`,
          expectedRowVersion:
            currentPage?.row_version !== undefined && !String(currentPage?.id || '').startsWith('default-')
              ? Number(currentPage.row_version)
              : undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Failed to save storefront page.')
      }
      setStatus(targetStatus)
      setPages((prev) => prev.map((p) => (p.slug === selectedSlug ? { ...p, ...json.page } : p)))
      setFeedback({ ok: true, text: `Saved "${title}" as ${targetStatus}.` })
      router.refresh()
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Save failed.' })
    } finally {
      setSaving(false)
    }
  }

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSaving(true)
    setFeedback(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('bucket', 'brand-assets')
      fd.append('title', mediaTitle || file.name)
      fd.append('altText', mediaAlt)
      const res = await fetch('/api/admin/merchandising/media', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok || !json.ok) throw new Error(json.error || 'Upload failed.')
      setMediaAssets((prev) => [json.asset, ...prev])
      setMediaTitle('')
      setMediaAlt('')
      setFeedback({ ok: true, text: `Uploaded ${json.asset.title}.` })
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Upload failed.' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteMedia = async (id: string) => {
    setFeedback(null)
    const res = await fetch(`/api/admin/merchandising/media?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
    const json = await res.json()
    if (!res.ok || !json.ok) {
      setFeedback({ ok: false, text: json.error || 'Cannot delete media asset.' })
      return
    }
    setMediaAssets((prev) => prev.filter((a) => a.id !== id))
    setFeedback({ ok: true, text: 'Media asset deleted.' })
  }

  const saveMerchandisingConfig = async () => {
    setSaving(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/merchandising/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          featuredProductSlugs: featuredSlugs,
          newArrivalSlugs,
          featuredBrandSlugs,
          campaignPriorityCollectionSlug: null,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) throw new Error(json.error || 'Save failed.')
      setFeedback({ ok: true, text: 'Product merchandising priorities saved.' })
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Failed to save.' })
    } finally {
      setSaving(false)
    }
  }

  const saveCollection = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/merchandising/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: colSlug,
          internalName: colInternalName,
          publicTitle: colPublicTitle,
          description: colDescription,
          heroImageUrl: colHeroUrl || null,
          status: colStatus,
          productSlugs: colProductSlugs,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) throw new Error(json.error || 'Failed to save collection.')
      setCollections((prev) => {
        const filtered = prev.filter((c) => c.slug !== json.collection.slug)
        return [...filtered, json.collection]
      })
      setFeedback({ ok: true, text: `Collection "${colPublicTitle}" saved (${colStatus}).` })
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Save failed.' })
    } finally {
      setSaving(false)
    }
  }

  const saveSeoMetadata = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)
    try {
      const duplicateCanonical = data.seoMetadata.find(
        (m) => m.canonical_url && m.canonical_url === seoCanonical && m.entity_id !== seoEntityId
      )
      if (duplicateCanonical) {
        throw new Error(`Canonical URL "${seoCanonical}" is already assigned to "${duplicateCanonical.entity_id}".`)
      }
      const res = await fetch('/api/admin/seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType: 'page',
          entityId: seoEntityId,
          metaTitle: seoTitle,
          metaDescription: seoDesc,
          canonicalUrl: seoCanonical,
          ogImageUrl: seoOgImage,
          robotsIndex: true,
          robotsFollow: true,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) throw new Error(json.error || 'Failed to save SEO metadata.')
      setFeedback({ ok: true, text: `SEO & social metadata saved for "${seoEntityId}".` })
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Save failed.' })
    } finally {
      setSaving(false)
    }
  }

  const restoreRevision = async (pageId: string, revisionId: string) => {
    setSaving(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/merchandising/pages', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore_revision', pageId, revisionId }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) throw new Error(json.error || 'Restore failed.')
      setFeedback({ ok: true, text: 'Revision restored as a new draft revision.' })
      router.refresh()
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Restore failed.' })
    } finally {
      setSaving(false)
    }
  }

  const runScheduledPublisher = async () => {
    setSaving(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/internal/cms/publish-scheduled', { method: 'POST' })
      const json = await res.json()
      if (!res.ok || !json.ok) throw new Error(json.error || 'Scheduled publisher failed.')
      setFeedback({ ok: true, text: `Scheduled publisher processed ${json.publishedCount ?? 0} item(s).` })
      router.refresh()
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Trigger failed.' })
    } finally {
      setSaving(false)
    }
  }

  const filteredMedia = mediaAssets.filter((a) => {
    if (mediaFilter !== 'all' && a.media_type !== mediaFilter) return false
    if (mediaSearch.trim()) {
      const q = mediaSearch.toLowerCase()
      return (
        String(a.title || '').toLowerCase().includes(q) ||
        String(a.alt_text || '').toLowerCase().includes(q)
      )
    }
    return true
  })

  const pageChoices =
    activeTab === 'categories'
      ? pages.filter((p) => String(p.slug).startsWith('bikes-'))
      : pages

  return (
    <div className="space-y-6 w-full">
      {/* Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-pb-border">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent mb-1">
            Peak Bikes · Visual Commerce
          </p>
          <h1 className="text-2xl text-av-ivory tracking-tight">Merchandising Studio</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/bikes"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-pb-border text-xs text-av-mist hover:text-av-ivory hover:border-av-accent/50"
          >
            <Eye size={14} />
            <span>View Live /bikes</span>
          </Link>
        </div>
      </div>

      {/* Studio Sub-Navigation */}
      <nav aria-label="Merchandising Studio sections" className="flex flex-wrap gap-1.5">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = t.id === activeTab
          return (
            <Link
              key={t.id}
              href={t.href}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs transition-colors ${
                active
                  ? 'bg-av-accent text-av-abyss font-medium'
                  : 'bg-av-panel border border-pb-border text-av-mist hover:text-av-ivory hover:border-av-accent/40'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </Link>
          )
        })}
      </nav>

      {!data.isDbReady && (
        <div className="p-4 rounded border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
          Database migration <code className="text-av-ivory">20261221203000_merchandising_studio.sql</code> has not yet been applied. Showing live catalogue products and editorial defaults in preview mode.
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded border text-xs ${
            feedback.ok
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-lg bg-av-panel border border-pb-border">
              <p className="text-[11px] uppercase tracking-wider text-av-graphite">Managed Destinations</p>
              <p className="mt-2 text-3xl font-extralight text-av-ivory">{pages.length}</p>
              <p className="mt-1 text-xs text-av-mist">Homepage, /bikes & 5 Category Hubs</p>
            </div>
            <div className="p-5 rounded-lg bg-av-panel border border-pb-border">
              <p className="text-[11px] uppercase tracking-wider text-av-graphite">Live Catalogue Bikes</p>
              <p className="mt-2 text-3xl font-extralight text-av-accent">{data.catalogueProducts.length}</p>
              <p className="mt-1 text-xs text-av-mist">Authoritative SKUs & Pricing</p>
            </div>
            <div className="p-5 rounded-lg bg-av-panel border border-pb-border">
              <p className="text-[11px] uppercase tracking-wider text-av-graphite">Curated Collections</p>
              <p className="mt-2 text-3xl font-extralight text-av-ivory">{collections.length}</p>
              <p className="mt-1 text-xs text-av-mist">Seasonal & Discipline Campaigns</p>
            </div>
            <div className="p-5 rounded-lg bg-av-panel border border-pb-border">
              <p className="text-[11px] uppercase tracking-wider text-av-graphite">Media Assets</p>
              <p className="mt-2 text-3xl font-extralight text-av-ivory">{mediaAssets.length}</p>
              <p className="mt-1 text-xs text-av-mist">Desktop & Mobile Visual Library</p>
            </div>
          </div>

          <div className="rounded-lg bg-av-panel border border-pb-border overflow-hidden">
            <div className="px-5 py-3.5 border-b border-pb-border flex items-center justify-between">
              <h2 className="text-sm text-av-ivory">Managed Storefront Destinations</h2>
              <Link href="/admin/merchandising/pages" className="text-xs text-av-accent hover:underline">
                Open Visual Page Editor →
              </Link>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-av-abyss/60 text-av-graphite uppercase tracking-wider border-b border-pb-border">
                <tr>
                  <th className="px-4 py-2.5">Destination</th>
                  <th className="px-4 py-2.5">Route</th>
                  <th className="px-4 py-2.5">Blocks</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pb-border/60">
                {pages.slice(0, 7).map((p) => (
                  <tr key={p.slug} className="hover:bg-av-raised/40">
                    <td className="px-4 py-2.5 text-av-ivory">{p.title}</td>
                    <td className="px-4 py-2.5 font-mono text-av-mist">{p.route_path || `/${p.slug}`}</td>
                    <td className="px-4 py-2.5 text-av-mist">{Array.isArray(p.blocks_json) ? p.blocks_json.length : 0}</td>
                    <td className="px-4 py-2.5 capitalize text-av-accent">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2 & 3: STOREFRONT PAGES & CATEGORY EXPERIENCES (VISUAL PAGE EDITOR) */}
      {(activeTab === 'pages' || activeTab === 'categories') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Destination Rail */}
          <div className="lg:col-span-3 rounded-lg bg-av-panel border border-pb-border p-3 space-y-1">
            <p className="px-2 py-1 text-[11px] uppercase tracking-wider text-av-graphite">
              {activeTab === 'categories' ? 'Category Hubs' : 'Storefront Pages'}
            </p>
            {pageChoices.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => selectPageForEdit(p.slug)}
                className={`w-full text-left px-3 py-2.5 rounded text-xs transition-colors flex items-center justify-between ${
                  selectedSlug === p.slug
                    ? 'bg-av-accent/15 border border-av-accent/40 text-av-ivory'
                    : 'text-av-mist hover:bg-av-raised/60'
                }`}
              >
                <span>{p.title}</span>
                <span className="text-[10px] uppercase text-av-accent">{p.status}</span>
              </button>
            ))}
          </div>

          {/* Structured Visual Page Editor */}
          <div className="lg:col-span-9 rounded-lg bg-av-panel border border-pb-border p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-pb-border">
              <div>
                <h2 className="text-lg text-av-ivory">{title || selectedSlug}</h2>
                <p className="text-xs font-mono text-av-graphite">{currentPage?.route_path || `/${selectedSlug}`}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode(previewMode === 'desktop' ? null : 'desktop')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-pb-border text-xs text-av-mist hover:text-av-ivory"
                >
                  <Monitor size={14} /> Desktop Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode(previewMode === 'mobile' ? null : 'mobile')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-pb-border text-xs text-av-mist hover:text-av-ivory"
                >
                  <Smartphone size={14} /> Mobile Preview
                </button>
                <Link
                  href={`/admin/merchandising/preview/${selectedSlug}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-av-accent/40 text-xs text-av-accent hover:bg-av-accent/10"
                >
                  <Eye size={14} /> Draft Preview
                </Link>
              </div>
            </div>

            {previewMode && (
              <div className="p-4 rounded bg-av-abyss border border-pb-border">
                <div
                  className={`mx-auto rounded border border-white/10 bg-[#0A1020] overflow-hidden ${
                    previewMode === 'mobile' ? 'max-w-[390px]' : 'w-full'
                  }`}
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={(previewMode === 'mobile' ? mobileHeroImageUrl || heroImageUrl : heroImageUrl) || '/peak-bikes-hero.png'}
                      alt={title}
                      className="w-full h-full object-cover"
                      style={{ objectPosition: heroFocalPoint }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060A14] via-[#060A14]/50 to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-av-accent">Preview ({previewMode})</p>
                      <h3 className="text-2xl font-extralight text-av-ivory">{title}</h3>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    {blocks.filter((b) => b.visible !== false).map((b) => (
                      <div key={b.id} className="p-3 rounded border border-white/10 bg-[#111A2E]/60 text-xs">
                        <span className="text-[10px] uppercase tracking-wider text-av-accent">{b.type}</span>
                        <p className="text-av-ivory mt-0.5">{b.heading || BLOCK_TYPE_LABELS[b.type]?.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Hero Configuration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-av-mist mb-1">Page Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-xs text-av-mist mb-1">Workflow Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                >
                  <option value="draft">Draft</option>
                  <option value="in_review">In Review</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-av-mist mb-1">Desktop Hero Image URL</label>
                <input
                  value={heroImageUrl}
                  onChange={(e) => setHeroImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-xs text-av-mist mb-1">Mobile Hero Image URL</label>
                <input
                  value={mobileHeroImageUrl}
                  onChange={(e) => setMobileHeroImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-xs text-av-mist mb-1">Hero Focal Point</label>
                <select
                  value={heroFocalPoint}
                  onChange={(e) => setHeroFocalPoint(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                >
                  <option value="center center">Center</option>
                  <option value="center top">Top</option>
                  <option value="center bottom">Bottom</option>
                  <option value="left center">Left</option>
                  <option value="right center">Right</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-av-mist mb-1">Overlay Treatment</label>
                <select
                  value={heroOverlay}
                  onChange={(e) => setHeroOverlay(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                >
                  <option value="dark-gradient">Dark Gradient</option>
                  <option value="scrim-heavy">Heavy Scrim</option>
                  <option value="subtle">Subtle</option>
                  <option value="none">None</option>
                </select>
              </div>
            </div>

            {status === 'scheduled' && (
              <div>
                <label className="block text-xs text-av-mist mb-1">Scheduled Publish Date & Time (UTC)</label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                />
              </div>
            )}

            {/* Structured Blocks */}
            <div className="space-y-3 pt-4 border-t border-pb-border">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm text-av-ivory">Structured Content Blocks ({blocks.length})</h3>
                <div className="flex flex-wrap gap-1.5">
                  {MERCHANDISING_BLOCK_TYPES.map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => addBlock(bt)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-av-abyss border border-pb-border text-[11px] text-av-mist hover:text-av-accent hover:border-av-accent/40"
                    >
                      <Plus size={11} />
                      <span>{BLOCK_TYPE_LABELS[bt].label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {blocks.map((blk, idx) => (
                <div key={blk.id} className="p-4 rounded bg-av-abyss/80 border border-pb-border space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-av-accent uppercase tracking-wider">
                      {idx + 1}. {BLOCK_TYPE_LABELS[blk.type]?.label ?? blk.type}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 text-[11px] text-av-mist mr-2">
                        <input
                          type="checkbox"
                          checked={blk.visible !== false}
                          onChange={(e) =>
                            setBlocks((prev) =>
                              prev.map((b, i) => (i === idx ? { ...b, visible: e.target.checked } : b))
                            )
                          }
                        />
                        Visible
                      </label>
                      <button type="button" onClick={() => moveBlock(idx, -1)} aria-label="Move up" className="p-1 text-av-mist hover:text-av-ivory">
                        <ArrowUp size={13} />
                      </button>
                      <button type="button" onClick={() => moveBlock(idx, 1)} aria-label="Move down" className="p-1 text-av-mist hover:text-av-ivory">
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove block"
                        className="p-1 text-rose-300 hover:text-rose-200"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      placeholder="Eyebrow"
                      value={blk.eyebrow || ''}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, eyebrow: e.target.value } : b)))
                      }
                      className="px-3 py-1.5 rounded bg-av-panel border border-pb-border text-xs text-av-ivory"
                    />
                    <input
                      placeholder="Heading"
                      value={blk.heading || ''}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, heading: e.target.value } : b)))
                      }
                      className="px-3 py-1.5 rounded bg-av-panel border border-pb-border text-xs text-av-ivory"
                    />
                    <input
                      placeholder="CTA Label"
                      value={blk.ctaText || ''}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, ctaText: e.target.value } : b)))
                      }
                      className="px-3 py-1.5 rounded bg-av-panel border border-pb-border text-xs text-av-ivory"
                    />
                    <input
                      placeholder="CTA Destination (e.g. /bikes/all)"
                      value={blk.ctaUrl || ''}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, ctaUrl: e.target.value } : b)))
                      }
                      className="px-3 py-1.5 rounded bg-av-panel border border-pb-border text-xs text-av-ivory"
                    />
                  </div>
                  {blk.type === 'featured_product_showcase' && (
                    <div className="pt-2">
                      <p className="text-[11px] text-av-graphite mb-1.5">Select Featured Catalogue Products:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {data.catalogueProducts.slice(0, 12).map((cp) => {
                          const selected = (blk.productSlugs || []).includes(cp.slug)
                          return (
                            <button
                              key={cp.slug}
                              type="button"
                              onClick={() =>
                                setBlocks((prev) =>
                                  prev.map((b, i) => {
                                    if (i !== idx) return b
                                    const cur = b.productSlugs || []
                                    return {
                                      ...b,
                                      productSlugs: selected ? cur.filter((s) => s !== cp.slug) : [...cur, cp.slug],
                                    }
                                  })
                                )
                              }
                              className={`px-2.5 py-1 rounded text-[11px] border ${
                                selected
                                  ? 'border-av-accent bg-av-accent/15 text-av-ivory'
                                  : 'border-pb-border text-av-mist'
                              }`}
                            >
                              {cp.name} (£{cp.price.toLocaleString()})
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Workflow Actions */}
            <div className="pt-4 border-t border-pb-border flex flex-wrap items-center justify-between gap-3">
              <input
                placeholder="Revision change note (optional)"
                value={changeSummary}
                onChange={(e) => setChangeSummary(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
              />
              <div className="flex flex-wrap gap-2">
                {data.permissions.canWriteCms && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => savePage('draft')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-pb-border text-xs text-av-ivory hover:border-av-accent"
                    >
                      <Save size={13} /> Save Draft
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => savePage('in_review')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-amber-400/40 text-xs text-amber-200 hover:bg-amber-400/10"
                    >
                      Submit for Review
                    </button>
                  </>
                )}
                {data.permissions.canPublishCms && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => savePage('published')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-av-accent text-xs font-medium text-av-abyss hover:bg-[#87A88A]"
                  >
                    <Send size={13} /> Publish Live
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: VISUAL MEDIA LIBRARY */}
      {activeTab === 'media' && (
        <div className="space-y-6">
          {data.permissions.canManageMedia && (
            <div className="rounded-lg bg-av-panel border border-pb-border p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs text-av-mist mb-1">Asset Name</label>
                <input
                  value={mediaTitle}
                  onChange={(e) => setMediaTitle(e.target.value)}
                  placeholder="e.g. Enduro Hero Desktop"
                  className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                />
              </div>
              <div>
                <label className="block text-xs text-av-mist mb-1">Alternative Text (Alt)</label>
                <input
                  value={mediaAlt}
                  onChange={(e) => setMediaAlt(e.target.value)}
                  placeholder="Descriptive alt text for accessibility"
                  className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory"
                />
              </div>
              <div className="md:col-span-2">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded bg-av-accent text-av-abyss text-xs font-medium cursor-pointer hover:bg-[#87A88A]">
                  <Upload size={14} />
                  <span>Upload Image or Video (JPEG/PNG/WebP/AVIF/MP4/WebM)</span>
                  <input type="file" accept="image/*,video/mp4,video/webm" onChange={handleMediaUpload} className="hidden" />
                </label>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={mediaSearch}
              onChange={(e) => setMediaSearch(e.target.value)}
              placeholder="Search media by name or alt text..."
              className="px-3 py-2 rounded bg-av-panel border border-pb-border text-xs text-av-ivory w-72"
            />
            <div className="flex gap-1.5">
              {(['all', 'image', 'video'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setMediaFilter(f)}
                  className={`px-3 py-1.5 rounded text-xs uppercase ${
                    mediaFilter === f ? 'bg-av-accent text-av-abyss' : 'bg-av-panel border border-pb-border text-av-mist'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredMedia.length === 0 ? (
              <div className="col-span-full p-6 rounded bg-av-panel border border-pb-border text-xs text-av-mist">
                No uploaded media assets yet. Upload images or videos above to manage focal points, alt text, and usage tracking.
              </div>
            ) : (
              filteredMedia.map((a) => (
                <div key={a.id} className="rounded bg-av-panel border border-pb-border overflow-hidden flex flex-col">
                  <div className="aspect-[16/10] bg-av-abyss overflow-hidden">
                    {a.media_type === 'video' ? (
                      <video src={a.public_url} className="w-full h-full object-cover" controls />
                    ) : (
                      <img src={a.public_url} alt={a.alt_text || a.title} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-av-ivory truncate">{a.title}</p>
                      <p className="text-[11px] text-av-graphite truncate">Alt: {a.alt_text || 'Not set'}</p>
                      <p className="text-[11px] text-av-accent">Used in {a.usages?.length ?? 0} location(s)</p>
                    </div>
                    {data.permissions.canManageMedia && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMedia(a.id)}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200"
                      >
                        <Trash2 size={12} /> Delete Asset
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: PRODUCT MERCHANDISING */}
      {activeTab === 'products' && (
        <div className="space-y-6 rounded-lg bg-av-panel border border-pb-border p-6">
          <div>
            <h2 className="text-lg text-av-ivory">Product Merchandising Priorities</h2>
            <p className="text-xs text-av-mist mt-1">
              Select products and brands from the live Peak Bikes catalogue. Prices, stock counts, and entitlement discounts remain strictly governed by the product and pricing engines.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs uppercase tracking-wider text-av-accent">Featured Products ({featuredSlugs.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {data.catalogueProducts.map((p) => {
                const active = featuredSlugs.includes(p.slug)
                return (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() =>
                      setFeaturedSlugs((prev) => (active ? prev.filter((s) => s !== p.slug) : [...prev, p.slug]))
                    }
                    className={`p-3 rounded border text-left text-xs transition-colors ${
                      active ? 'border-av-accent bg-av-accent/15 text-av-ivory' : 'border-pb-border bg-av-abyss/60 text-av-mist'
                    }`}
                  >
                    <p className="font-medium text-av-ivory">{p.name}</p>
                    <p className="text-[11px] text-av-graphite mt-0.5">
                      {p.brand} · £{p.price.toLocaleString()} · {p.inStock ? 'In Stock' : 'Out of Stock'}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-pb-border">
            <h3 className="text-xs uppercase tracking-wider text-av-accent">Featured Brands ({featuredBrandSlugs.length})</h3>
            <div className="flex flex-wrap gap-2">
              {data.catalogueBrands.map((b) => {
                const active = featuredBrandSlugs.includes(b.slug)
                return (
                  <button
                    key={b.slug}
                    type="button"
                    onClick={() =>
                      setFeaturedBrandSlugs((prev) => (active ? prev.filter((s) => s !== b.slug) : [...prev, b.slug]))
                    }
                    className={`px-3 py-1.5 rounded border text-xs ${
                      active ? 'border-av-accent bg-av-accent/15 text-av-ivory' : 'border-pb-border text-av-mist'
                    }`}
                  >
                    {b.name}
                  </button>
                )
              })}
            </div>
          </div>

          {data.permissions.canManageMerchandising && (
            <button
              type="button"
              disabled={saving}
              onClick={saveMerchandisingConfig}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-av-accent text-av-abyss text-xs font-medium hover:bg-[#87A88A]"
            >
              <Save size={14} /> Save Merchandising Priorities
            </button>
          )}
        </div>
      )}

      {/* TAB 6: COLLECTIONS & CAMPAIGNS */}
      {activeTab === 'collections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={saveCollection} className="lg:col-span-7 rounded-lg bg-av-panel border border-pb-border p-6 space-y-4">
            <h2 className="text-lg text-av-ivory">Create / Edit Curated Collection</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={colSlug} onChange={(e) => setColSlug(e.target.value)} placeholder="Slug (e.g. new-season-2027)" className="px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
              <input value={colInternalName} onChange={(e) => setColInternalName(e.target.value)} placeholder="Internal Name" className="px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
              <input value={colPublicTitle} onChange={(e) => setColPublicTitle(e.target.value)} placeholder="Public Title" className="px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
              <select value={colStatus} onChange={(e) => setColStatus(e.target.value as any)} className="px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory">
                <option value="draft">Draft</option>
                <option value="in_review">In Review</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <input value={colHeroUrl} onChange={(e) => setColHeroUrl(e.target.value)} placeholder="Hero Image URL" className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
            <textarea value={colDescription} onChange={(e) => setColDescription(e.target.value)} placeholder="Collection description" rows={3} className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
            <div>
              <p className="text-[11px] text-av-graphite mb-1.5">Collection Products:</p>
              <div className="flex flex-wrap gap-1.5">
                {data.catalogueProducts.slice(0, 10).map((p) => {
                  const sel = colProductSlugs.includes(p.slug)
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() =>
                        setColProductSlugs((prev) => (sel ? prev.filter((s) => s !== p.slug) : [...prev, p.slug]))
                      }
                      className={`px-2.5 py-1 rounded text-[11px] border ${
                        sel ? 'border-av-accent bg-av-accent/15 text-av-ivory' : 'border-pb-border text-av-mist'
                      }`}
                    >
                      {p.name}
                    </button>
                  )
                })}
              </div>
            </div>
            {data.permissions.canManageMerchandising && (
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-av-accent text-av-abyss text-xs font-medium">
                <Save size={14} /> Save Collection
              </button>
            )}
          </form>

          <div className="lg:col-span-5 rounded-lg bg-av-panel border border-pb-border p-5 space-y-3">
            <h3 className="text-sm text-av-ivory">Existing Collections ({collections.length})</h3>
            {collections.length === 0 ? (
              <p className="text-xs text-av-graphite">No collections saved yet.</p>
            ) : (
              collections.map((c) => (
                <div key={c.slug} className="p-3 rounded bg-av-abyss border border-pb-border flex items-center justify-between text-xs">
                  <div>
                    <p className="text-av-ivory">{c.public_title}</p>
                    <p className="text-[11px] font-mono text-av-graphite">/{c.slug}</p>
                  </div>
                  <span className="uppercase text-[10px] text-av-accent">{c.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 7: PUBLISHING & SCHEDULING */}
      {activeTab === 'publishing' && (
        <div className="space-y-4 rounded-lg bg-av-panel border border-pb-border p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg text-av-ivory">Publishing & Server-Side Scheduling</h2>
              <p className="text-xs text-av-mist">
                Scheduled pages and collections publish atomically via Supabase <code className="text-av-accent">process_scheduled_cms_publications()</code> and Vercel Cron.
              </p>
            </div>
            {data.permissions.canWriteCms && (
              <button
                type="button"
                disabled={saving}
                onClick={runScheduledPublisher}
                className="inline-flex items-center gap-2 px-4 py-2 rounded bg-av-accent text-av-abyss text-xs font-medium"
              >
                <Send size={13} /> Run Scheduled Publisher Now
              </button>
            )}
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-av-abyss/60 text-av-graphite uppercase border-b border-pb-border">
              <tr>
                <th className="px-4 py-2.5">Page</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Scheduled At</th>
                <th className="px-4 py-2.5">Published Version</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pb-border/60">
              {pages.map((p) => (
                <tr key={p.slug}>
                  <td className="px-4 py-2.5 text-av-ivory">{p.title}</td>
                  <td className="px-4 py-2.5 uppercase text-av-accent">{p.status}</td>
                  <td className="px-4 py-2.5 text-av-mist">{p.scheduled_publish_at || '—'}</td>
                  <td className="px-4 py-2.5 text-av-mist">v{p.published_version ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 8: SEO & SOCIAL METADATA */}
      {activeTab === 'seo' && (
        <form onSubmit={saveSeoMetadata} className="rounded-lg bg-av-panel border border-pb-border p-6 space-y-4 max-w-3xl">
          <h2 className="text-lg text-av-ivory">SEO & Social Metadata</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-av-mist mb-1">Storefront Page Target</label>
              <select value={seoEntityId} onChange={(e) => setSeoEntityId(e.target.value)} className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory">
                {pages.map((p) => (
                  <option key={p.slug} value={p.slug}>{p.title} ({p.route_path || p.slug})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-av-mist mb-1">Canonical URL</label>
              <input value={seoCanonical} onChange={(e) => setSeoCanonical(e.target.value)} className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-av-mist mb-1">SEO Page Title (max 70 chars)</label>
            <input maxLength={70} value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
          </div>
          <div>
            <label className="block text-xs text-av-mist mb-1">Meta Description (max 165 chars)</label>
            <textarea maxLength={165} rows={2} value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
          </div>
          <div>
            <label className="block text-xs text-av-mist mb-1">Open Graph Social Image URL</label>
            <input value={seoOgImage} onChange={(e) => setSeoOgImage(e.target.value)} className="w-full px-3 py-2 rounded bg-av-abyss border border-pb-border text-xs text-av-ivory" />
          </div>
          {data.permissions.canWriteSeo && (
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-av-accent text-av-abyss text-xs font-medium">
              <Save size={14} /> Save SEO & Social Metadata
            </button>
          )}
        </form>
      )}

      {/* TAB 9: REVISION HISTORY */}
      {activeTab === 'revisions' && (
        <div className="space-y-4 rounded-lg bg-av-panel border border-pb-border p-6">
          <h2 className="text-lg text-av-ivory">Revision History</h2>
          <p className="text-xs text-av-mist">
            Restoring a previous revision creates a new draft revision and preserves the full audit log.
          </p>
          {pages.map((p) => {
            const revs = Array.isArray(p.cms_page_revisions) ? p.cms_page_revisions : []
            return (
              <div key={p.slug} className="p-4 rounded bg-av-abyss border border-pb-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-av-ivory">{p.title}</span>
                  <span className="text-[11px] font-mono text-av-graphite">{revs.length} revision(s)</span>
                </div>
                {revs.length > 0 && (
                  <div className="divide-y divide-pb-border/50">
                    {revs.map((r: any) => (
                      <div key={r.id} className="py-2 flex items-center justify-between text-xs">
                        <div>
                          <span className="text-av-accent">Rev #{r.revision_number}</span>
                          <span className="text-av-mist ml-2">{r.change_summary || r.title}</span>
                          <span className="text-av-graphite ml-2">{r.created_at}</span>
                        </div>
                        {data.permissions.canPublishCms && (
                          <button
                            type="button"
                            onClick={() => restoreRevision(p.id, r.id)}
                            className="inline-flex items-center gap-1 text-av-accent hover:underline"
                          >
                            <RotateCcw size={12} /> Restore
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
