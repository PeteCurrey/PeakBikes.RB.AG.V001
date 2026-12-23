'use client'

import React, { useState } from 'react'
import { SHIPPING_CLASSES } from '@/config/delivery'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
  CheckCircle2,
  Star,
} from 'lucide-react'
import {
  PRODUCT_TYPES,
  PRODUCT_SUBTYPES,
  PRODUCT_STATUSES,
  SPEC_TEMPLATES,
  GEOMETRY_FIELDS,
  type ProductType,
  type ProductStatus,
} from '@/lib/admin/catalogue'

interface VariantRow {
  id?: string
  sku: string
  barcode_gtin: string
  title: string
  option_values: Record<string, string>
  price_gbp: number
  compare_at_gbp: number | null
  cost_price_gbp: number | null
  weight_grams: number | null
  shipping_class: string
  stock_count: number
  is_active: boolean
}

interface MediaRow {
  media_type: 'image' | 'video'
  storage_path: string | null
  url: string
  alt_text: string
  caption: string
  is_primary: boolean
  rights_basis: 'own' | 'supplier' | null
  sort_order: number
}

interface DocRow {
  title: string
  doc_type: 'manual' | 'geometry_chart' | 'warranty' | 'spec_sheet'
  url: string
}

export function ProductEditor({
  mode,
  initialProduct,
  brands,
  categories,
  otherProducts,
  fittingTypes = [],
  publishNeeds = [],
  canWrite,
  canPublish,
  canReadCost,
  canWriteCost,
}: {
  mode: 'create' | 'edit'
  initialProduct: any | null
  brands: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  fittingTypes?: string[]
  publishNeeds?: string[]
  otherProducts: { id: string; name: string }[]
  canWrite: boolean
  canPublish: boolean
  canReadCost: boolean
  canWriteCost: boolean
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'general' | 'specs' | 'variants' | 'media' | 'merchandising'>('general')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const [name, setName] = useState<string>(initialProduct?.name ?? '')
  const [slug, setSlug] = useState<string>(initialProduct?.slug ?? '')
  const [productType, setProductType] = useState<ProductType>(initialProduct?.product_type ?? 'bicycle')
  const [subtype, setSubtype] = useState<string>(initialProduct?.subtype ?? 'full-suspension')
  const [brandId, setBrandId] = useState<string>(initialProduct?.brand_id ?? '')
  const [categoryIds, setCategoryIds] = useState<string[]>(
    (initialProduct?.product_categories ?? []).map((c: any) => c.category_id)
  )
  const [status, setStatus] = useState<ProductStatus>(initialProduct?.status ?? 'draft')
  const [scheduledAt, setScheduledAt] = useState<string>(
    initialProduct?.scheduled_publish_at ? initialProduct.scheduled_publish_at.slice(0, 16) : ''
  )
  const [priceGbp, setPriceGbp] = useState<number>(Number(initialProduct?.price_gbp ?? 0))
  const [compareAtGbp, setCompareAtGbp] = useState<string>(
    initialProduct?.compare_at_gbp !== null && initialProduct?.compare_at_gbp !== undefined
      ? String(initialProduct.compare_at_gbp)
      : ''
  )
  const [taxClass, setTaxClass] = useState<string>(initialProduct?.tax_class ?? 'standard_vat_20')
  const [inStock, setInStock] = useState<boolean>(initialProduct?.in_stock ?? true)
  const [tagsText, setTagsText] = useState<string>((initialProduct?.tags ?? []).join(', '))

  const [fittingType, setFittingType] = useState<string>(initialProduct?.fitting_type ?? '')

  // Descriptions & Specs
  const [shortDesc, setShortDesc] = useState<string>(initialProduct?.short_description ?? '')
  const [description, setDescription] = useState<string>(initialProduct?.description ?? '')
  const [highlightsText, setHighlightsText] = useState<string>(
    Array.isArray(initialProduct?.highlights) ? initialProduct.highlights.join('\n') : ''
  )
  const [specs, setSpecs] = useState<Record<string, string>>(initialProduct?.specs ?? {})
  const [geometry, setGeometry] = useState<Record<string, string>>(initialProduct?.geometry ?? {})
  const [compatibility, setCompatibility] = useState<Record<string, string>>(
    initialProduct?.compatibility ?? {}
  )
  const [newSpecKey, setNewSpecKey] = useState('')
  const [newSpecVal, setNewSpecVal] = useState('')

  // Variants
  const [variants, setVariants] = useState<VariantRow[]>(
    (initialProduct?.product_variants ?? []).map((v: any) => ({
      id: v.id,
      sku: v.sku,
      barcode_gtin: v.barcode_gtin ?? '',
      title: v.title,
      option_values: v.option_values ?? {},
      price_gbp: Number(v.price_gbp),
      compare_at_gbp: v.compare_at_gbp !== null ? Number(v.compare_at_gbp) : null,
      cost_price_gbp: v.cost_price_gbp !== null && v.cost_price_gbp !== undefined ? Number(v.cost_price_gbp) : null,
      weight_grams: v.weight_grams ?? null,
      shipping_class: v.shipping_class ?? 'standard',
      stock_count: Number(v.stock_count ?? 0),
      is_active: v.is_active ?? true,
    }))
  )

  // Media & Documents
  const [media, setMedia] = useState<MediaRow[]>(
    (initialProduct?.product_media ?? []).map((m: any, idx: number) => ({
      media_type: m.media_type ?? 'image',
      storage_path: m.storage_path ?? null,
      url: m.url,
      alt_text: m.alt_text ?? '',
      caption: m.caption ?? '',
      is_primary: Boolean(m.is_primary),
      rights_basis: m.rights_basis ?? null,
      sort_order: m.sort_order ?? idx,
    }))
  )
  const [documents, setDocuments] = useState<DocRow[]>(
    (initialProduct?.product_documents ?? []).map((d: any) => ({
      title: d.title,
      doc_type: d.doc_type ?? 'manual',
      url: d.url,
    }))
  )

  // Merchandising & Relations
  const [flags, setFlags] = useState({
    featured: Boolean(initialProduct?.merchandising_flags?.featured ?? initialProduct?.is_featured),
    best_seller: Boolean(initialProduct?.merchandising_flags?.best_seller),
    new_arrival: Boolean(initialProduct?.merchandising_flags?.new_arrival),
    on_sale: Boolean(initialProduct?.merchandising_flags?.on_sale),
    homepage: Boolean(initialProduct?.merchandising_flags?.homepage),
  })
  const [promoStartsAt, setPromoStartsAt] = useState<string>(
    initialProduct?.promo_schedule?.starts_at ?? ''
  )
  const [promoEndsAt, setPromoEndsAt] = useState<string>(
    initialProduct?.promo_schedule?.ends_at ?? ''
  )
  const [relatedIds, setRelatedIds] = useState<string[]>(
    (initialProduct?.product_relations ?? [])
      .filter((r: any) => r.relation_type === 'related')
      .map((r: any) => r.related_product_id)
  )
  const [accessoryIds, setAccessoryIds] = useState<string[]>(
    (initialProduct?.product_relations ?? [])
      .filter((r: any) => r.relation_type === 'recommended_accessory')
      .map((r: any) => r.related_product_id)
  )

  const handleNameChange = (val: string) => {
    setName(val)
    if (mode === 'create' && !initialProduct) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      )
    }
  }

  const handleFileUpload = async (file: File, bucket: 'product-media' | 'documents') => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('bucket', bucket)
    const res = await fetch('/api/admin/media/upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (!res.ok || !data.ok) {
      setMessage({ ok: false, text: data.error || 'Upload failed.' })
      return
    }
    if (bucket === 'product-media') {
      setMedia((prev) => [
        ...prev,
        {
          media_type: file.type.startsWith('video/') ? 'video' : 'image',
          storage_path: data.path,
          url: data.url,
          alt_text: name,
          caption: '',
          is_primary: prev.length === 0,
          rights_basis: null,
          sort_order: prev.length,
        },
      ])
    } else {
      setDocuments((prev) => [
        ...prev,
        { title: file.name, doc_type: 'manual', url: data.url },
      ])
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    const payload = {
      name,
      slug,
      product_type: productType,
      subtype: subtype || null,
      brand_id: brandId || null,
      category_id: categoryIds[0] || null,
      category_ids: categoryIds,
      status,
      scheduled_publish_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      price_gbp: Number(priceGbp),
      compare_at_gbp: compareAtGbp ? Number(compareAtGbp) : null,
      tax_class: taxClass,
      in_stock: inStock,
      is_featured: flags.featured,
      short_description: shortDesc || null,
      description: description || null,
      highlights: highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      fitting_type: fittingType || null,
      specs,
      geometry,
      compatibility,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      merchandising_flags: flags,
      promo_schedule: {
        starts_at: promoStartsAt || null,
        ends_at: promoEndsAt || null,
      },
      variants: variants.map((v, idx) => ({
        ...v,
        barcode_gtin: v.barcode_gtin || null,
        cost_price_gbp: canWriteCost ? v.cost_price_gbp : undefined,
        sort_order: idx,
      })),
      media: media.map((m, idx) => ({
        ...m,
        alt_text: m.alt_text || null,
        caption: m.caption || null,
        sort_order: idx,
      })),
      documents,
      related_product_ids: relatedIds,
      recommended_accessory_ids: accessoryIds,
    }

    const endpoint =
      mode === 'create'
        ? '/api/admin/products'
        : `/api/admin/products/${initialProduct.id}`
    const method = mode === 'create' ? 'POST' : 'PATCH'

    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    setSaving(false)

    if (!res.ok || !data.ok) {
      setMessage({ ok: false, text: data.error || 'Failed to save product.' })
      return
    }

    setMessage(data.notice ? { ok: false, text: data.notice } : { ok: true, text: 'Product saved.' })
    if (data.status) setStatus(data.status)
    if (mode === 'create' && data.product?.id) {
      router.push(`/admin/products/${data.product.id}`)
    } else {
      router.refresh()
    }
  }

  const tabs = [
    { id: 'general', label: 'General & Pricing' },
    { id: 'specs', label: 'Descriptions & Cycling Specs' },
    { id: 'variants', label: `Variants & SKUs (${variants.length})` },
    { id: 'media', label: `Media & Docs (${media.length})` },
    { id: 'merchandising', label: 'Merchandising & Relations' },
  ] as const

  return (
    <form onSubmit={handleSave} className="space-y-5 w-full">
      {publishNeeds.length > 0 && (
        <p className="p-3 rounded border border-amber-500/30 bg-amber-500/10 text-xs text-amber-900">
          Before this can go on sale it needs: {publishNeeds.join('; ')}.
        </p>
      )}
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="p-2 rounded bg-surface border border-line text-body hover:text-ink"
          >
            <ArrowLeft size={15} />
          </Link>
          <div>
            <h1 className="text-xl text-ink tracking-tight">
              {mode === 'create' ? 'New Product' : name || 'Edit Product'}
            </h1>
            <p className="text-xs text-muted font-mono">/{slug || 'new-product'}</p>
          </div>
        </div>

        {canWrite && (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-brand text-white text-xs font-normal hover:bg-brand-dark disabled:opacity-50"
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Product'}</span>
          </button>
        )}
      </div>

      {message && (
        <div
          className={`p-3 rounded border text-xs flex items-center gap-2 ${
            message.ok
              ? 'bg-success/10 border-success/30 text-success'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700'
          }`}
        >
          {message.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 text-xs border-b-2 transition-colors ${
              activeTab === t.id
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-body'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: General & Pricing */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-surface border border-line rounded-lg p-5">
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-body mb-1">Product Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-sm text-ink"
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-body mb-1">Product Type</label>
                <select
                  value={productType}
                  onChange={(e) => {
                    const nextType = e.target.value as ProductType
                    setProductType(nextType)
                    setSubtype(PRODUCT_SUBTYPES[nextType][0]?.slug ?? '')
                  }}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
                >
                  {PRODUCT_TYPES.map((pt) => (
                    <option key={pt} value={pt} className="capitalize">
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-body mb-1">Subtype</label>
                <select
                  value={subtype}
                  onChange={(e) => setSubtype(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
                >
                  {subtype && !PRODUCT_SUBTYPES[productType].some((st) => st.slug === subtype) && <option value={subtype}>{subtype} (old)</option>}
                  {PRODUCT_SUBTYPES[productType].map((st) => (
                    <option key={st.slug} value={st.slug}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="fitting-type" className="block text-xs text-body mb-1">Fit it for me</label>
              <select
                id="fitting-type"
                value={fittingType}
                onChange={(e) => setFittingType(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              >
                <option value="">Decide from the subtype</option>
                <option value="none">Do not offer fitting</option>
                {fittingTypes.map((type) => <option key={type} value={type}>Fit as: {type.replace(/-/g, ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-body mb-1">Brand</label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              >
                <option value="">Unassigned</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-body mb-1">Tags (comma-separated)</label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Enduro, Carbon, 29er"
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-body mb-1">Price (GBP)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={priceGbp}
                  onChange={(e) => setPriceGbp(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-sm text-ink"
                />
              </div>
              <div>
                <label className="block text-xs text-body mb-1">Compare-at / RRP (GBP)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={compareAtGbp}
                  onChange={(e) => setCompareAtGbp(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-sm text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-body mb-1">Publication Status</label>
                <select
                  value={status}
                  disabled={!canPublish}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink disabled:opacity-50"
                >
                  {PRODUCT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-body mb-1">Tax Classification</label>
                <select
                  value={taxClass}
                  onChange={(e) => setTaxClass(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
                >
                  <option value="standard_vat_20">UK Standard VAT (20%)</option>
                  <option value="zero_rated_0">Zero-Rated (0% — Helmets/Kids)</option>
                  <option value="exempt">Exempt</option>
                </select>
              </div>
            </div>

            {status === 'scheduled' && (
              <div>
                <label className="block text-xs text-body mb-1">Scheduled Publish Date/Time</label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-body pt-1">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
              />
              <span>Available / In Stock on Storefront</span>
            </label>

            <div>
              <label className="block text-xs text-body mb-1.5">Categories (multi-select)</label>
              <div className="max-h-36 overflow-y-auto p-2.5 rounded bg-page border border-line space-y-1.5">
                {categories.length === 0 ? (
                  <span className="text-xs text-muted">No categories created yet.</span>
                ) : (
                  categories.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-xs text-body">
                      <input
                        type="checkbox"
                        checked={categoryIds.includes(c.id)}
                        onChange={() =>
                          setCategoryIds((prev) =>
                            prev.includes(c.id)
                              ? prev.filter((id) => id !== c.id)
                              : [...prev, c.id]
                          )
                        }
                      />
                      <span>{c.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Descriptions & Cycling Specs */}
      {activeTab === 'specs' && (
        <div className="space-y-5 bg-surface border border-line rounded-lg p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-body mb-1">Short Description</label>
              <textarea
                rows={3}
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                className="w-full p-2.5 rounded bg-page border border-line text-xs text-ink"
              />
            </div>
            <div>
              <label className="block text-xs text-body mb-1">Key Highlights (one per line)</label>
              <textarea
                rows={3}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className="w-full p-2.5 rounded bg-page border border-line text-xs text-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-body mb-1">Full Product Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2.5 rounded bg-page border border-line text-xs text-ink"
            />
          </div>

          {/* Structured Cycling Specs */}
          <div className="space-y-3 pt-2 border-t border-line">
            <div className="flex items-center justify-between">
              <h3 className="text-sm text-ink capitalize">{productType} Specifications</h3>
              <span className="text-xs text-muted">Leave blank if not applicable</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SPEC_TEMPLATES[productType].map((field) => (
                <div key={field}>
                  <label className="block text-xs text-muted mb-1">{field}</label>
                  <input
                    type="text"
                    value={specs[field] ?? ''}
                    onChange={(e) => setSpecs((prev) => ({ ...prev, [field]: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded bg-page border border-line text-xs text-ink"
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <input
                type="text"
                placeholder="Custom spec name"
                value={newSpecKey}
                onChange={(e) => setNewSpecKey(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-ink"
              />
              <input
                type="text"
                placeholder="Spec value"
                value={newSpecVal}
                onChange={(e) => setNewSpecVal(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-ink flex-1"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newSpecKey.trim()) return
                  setSpecs((prev) => ({ ...prev, [newSpecKey.trim()]: newSpecVal.trim() }))
                  setNewSpecKey('')
                  setNewSpecVal('')
                }}
                className="px-3 py-1.5 rounded bg-sunken border border-line text-xs text-ink"
              >
                Add Spec
              </button>
            </div>
          </div>

          {productType === 'bicycle' && (
            <div className="space-y-3 pt-3 border-t border-line">
              <h3 className="text-sm text-ink">Frame Geometry</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {GEOMETRY_FIELDS.map((field) => (
                  <div key={field}>
                    <label className="block text-xs text-muted mb-1">{field}</label>
                    <input
                      type="text"
                      value={geometry[field] ?? ''}
                      onChange={(e) =>
                        setGeometry((prev) => ({ ...prev, [field]: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-page border border-line text-xs text-ink"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {productType === 'component' && (
            <div className="space-y-3 pt-3 border-t border-line">
              <h3 className="text-sm text-ink">Component Compatibility</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {['Bottom Bracket / Mount', 'Speed / Cable Pull', 'Max Tyre / Rotor Clearance'].map(
                  (field) => (
                    <div key={field}>
                      <label className="block text-xs text-muted mb-1">{field}</label>
                      <input
                        type="text"
                        value={compatibility[field] ?? ''}
                        onChange={(e) =>
                          setCompatibility((prev) => ({ ...prev, [field]: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-page border border-line text-xs text-ink"
                      />
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Variants & SKUs */}
      {activeTab === 'variants' && (
        <div className="space-y-4 bg-surface border border-line rounded-lg p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm text-ink">Sellable Variants & SKUs</h3>
              <p className="text-xs text-muted">
                Each sellable size/colour/wheel combination has its own SKU, price, and stock record.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setVariants((prev) => [
                  ...prev,
                  {
                    sku: `${(slug || 'PB').toUpperCase().slice(0, 8)}-${prev.length + 1}`,
                    barcode_gtin: '',
                    title: 'Medium',
                    option_values: { size: 'M' },
                    price_gbp: priceGbp,
                    compare_at_gbp: compareAtGbp ? Number(compareAtGbp) : null,
                    cost_price_gbp: null,
                    weight_grams: null,
                    shipping_class: 'standard',
                    stock_count: 0,
                    is_active: true,
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sunken border border-line text-xs text-ink"
            >
              <Plus size={13} />
              <span>Add Variant</span>
            </button>
          </div>

          <div className="space-y-3">
            {variants.map((v, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded bg-page border border-line grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs text-muted mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={v.sku}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, sku: e.target.value } : row))
                      )
                    }
                    className="w-full px-2 py-1.5 rounded bg-surface border border-line text-xs font-mono text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Variant Title</label>
                  <input
                    type="text"
                    required
                    value={v.title}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row))
                      )
                    }
                    className="w-full px-2 py-1.5 rounded bg-surface border border-line text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Barcode / GTIN</label>
                  <input
                    type="text"
                    value={v.barcode_gtin}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, barcode_gtin: e.target.value } : row
                        )
                      )
                    }
                    className="w-full px-2 py-1.5 rounded bg-surface border border-line text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1">Price (GBP)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={v.price_gbp}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, price_gbp: Number(e.target.value) } : row
                        )
                      )
                    }
                    className="w-full px-2 py-1.5 rounded bg-surface border border-line text-xs text-ink"
                  />
                </div>
                {canReadCost && (
                  <div>
                    <label className="block text-xs text-muted mb-1">Cost (GBP)</label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={!canWriteCost}
                      value={v.cost_price_gbp ?? ''}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? {
                                  ...row,
                                  cost_price_gbp: e.target.value ? Number(e.target.value) : null,
                                }
                              : row
                          )
                        )
                      }
                      className="w-full px-2 py-1.5 rounded bg-surface border border-line text-xs text-ink disabled:opacity-50"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs text-muted mb-1">{v.id ? 'Stock (Inventory)' : 'Opening stock'}</label>
                  <input
                    type="number"
                    min="0"
                    disabled={Boolean(v.id)}
                    title={v.id ? 'Change stock under Inventory' : 'Opening stock'}
                    value={v.stock_count}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, stock_count: Number(e.target.value) } : row
                        )
                      )
                    }
                    className="w-full px-2 py-1.5 rounded bg-surface border border-line text-xs text-ink"
                  />
                </div>
                <VariantExtras
                  variant={v}
                  onChange={(change) => setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, ...change } : row)))}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-700"
                    title="Remove variant"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Media & Documents */}
      {activeTab === 'media' && (
        <div className="space-y-5 bg-surface border border-line rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm text-ink">Images & Video</h3>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sunken border border-line text-xs text-ink cursor-pointer">
                <Upload size={13} />
                <span>Upload to Supabase Storage</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFileUpload(f, 'product-media')
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  setMedia((prev) => [
                    ...prev,
                    {
                      media_type: 'image',
                      storage_path: null,
                      url: '',
                      alt_text: name,
                      caption: '',
                      is_primary: prev.length === 0,
                      rights_basis: null,
                      sort_order: prev.length,
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-page border border-line text-xs text-body"
              >
                <Plus size={13} />
                <span>Add URL</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {media.map((m, idx) => (
              <div
                key={idx}
                className="p-3 rounded bg-page border border-line grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
              >
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    placeholder="https://..."
                    value={m.url}
                    onChange={(e) =>
                      setMedia((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, url: e.target.value } : row))
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-surface border border-line text-xs text-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <select
                    aria-label="Right to use this image"
                    value={m.rights_basis ?? ''}
                    onChange={(e) =>
                      setMedia((prev) => prev.map((row, i) => (i === idx ? { ...row, rights_basis: (e.target.value || null) as MediaRow['rights_basis'] } : row)))
                    }
                    className="w-full px-2 py-1.5 rounded bg-surface border border-line text-xs text-ink"
                  >
                    <option value="">Rights not confirmed</option>
                    <option value="own">We own it</option>
                    <option value="supplier">Supplier allows it</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    placeholder="Alt text"
                    value={m.alt_text}
                    onChange={(e) =>
                      setMedia((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, alt_text: e.target.value } : row
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-surface border border-line text-xs text-ink"
                  />
                </div>
                <div className="sm:col-span-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMedia((prev) =>
                        prev.map((row, i) => ({ ...row, is_primary: i === idx }))
                      )
                    }
                    className={`px-2 py-1 rounded border text-xs inline-flex items-center gap-1 ${
                      m.is_primary
                        ? 'bg-brand/15 border-brand/40 text-brand'
                        : 'bg-surface border-line text-muted'
                    }`}
                  >
                    <Star size={11} />
                    <span>{m.is_primary ? 'Primary' : 'Set Primary'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-700"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-line space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm text-ink">Downloadable Documents (PDFs)</h3>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sunken border border-line text-xs text-ink cursor-pointer">
                <Upload size={13} />
                <span>Upload PDF</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFileUpload(f, 'documents')
                  }}
                />
              </label>
            </div>
            {documents.map((d, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded bg-page border border-line text-xs">
                <span className="text-ink">{d.title}</span>
                <button
                  type="button"
                  onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-rose-700 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: Merchandising & Relations */}
      {activeTab === 'merchandising' && (
        <div className="space-y-5 bg-surface border border-line rounded-lg p-5">
          <div>
            <h3 className="text-sm text-ink mb-3">Merchandising Placement</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(
                [
                  ['featured', 'Featured Product'],
                  ['best_seller', 'Best Seller'],
                  ['new_arrival', 'New Arrival'],
                  ['on_sale', 'Sale Product'],
                  ['homepage', 'Homepage Lockup'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 p-2.5 rounded bg-page border border-line text-xs text-body"
                >
                  <input
                    type="checkbox"
                    checked={flags[key]}
                    onChange={(e) =>
                      setFlags((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-line">
            <div>
              <label className="block text-xs text-body mb-1">Promotional Placement Starts</label>
              <input
                type="datetime-local"
                value={promoStartsAt}
                onChange={(e) => setPromoStartsAt(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              />
            </div>
            <div>
              <label className="block text-xs text-body mb-1">Promotional Placement Ends</label>
              <input
                type="datetime-local"
                value={promoEndsAt}
                onChange={(e) => setPromoEndsAt(e.target.value)}
                className="w-full px-3 py-2 rounded bg-page border border-line text-xs text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-line">
            <div>
              <label className="block text-xs text-body mb-1.5">Related Products</label>
              <div className="max-h-40 overflow-y-auto p-2.5 rounded bg-page border border-line space-y-1">
                {otherProducts.map((op) => (
                  <label key={op.id} className="flex items-center gap-2 text-xs text-body">
                    <input
                      type="checkbox"
                      checked={relatedIds.includes(op.id)}
                      onChange={() =>
                        setRelatedIds((prev) =>
                          prev.includes(op.id) ? prev.filter((i) => i !== op.id) : [...prev, op.id]
                        )
                      }
                    />
                    <span>{op.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-body mb-1.5">Recommended Accessories</label>
              <div className="max-h-40 overflow-y-auto p-2.5 rounded bg-page border border-line space-y-1">
                {otherProducts.map((op) => (
                  <label key={op.id} className="flex items-center gap-2 text-xs text-body">
                    <input
                      type="checkbox"
                      checked={accessoryIds.includes(op.id)}
                      onChange={() =>
                        setAccessoryIds((prev) =>
                          prev.includes(op.id) ? prev.filter((i) => i !== op.id) : [...prev, op.id]
                        )
                      }
                    />
                    <span>{op.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}

function VariantExtras({ variant, onChange }: { variant: VariantRow; onChange: (change: Partial<VariantRow>) => void }) {
  const field = 'w-full px-2 py-1.5 rounded bg-surface border border-line text-xs text-ink'
  const setOption = (key: string, value: string) => {
    const { [key]: _old, ...rest } = variant.option_values
    onChange({ option_values: value.trim() ? { ...rest, [key]: value } : rest })
  }
  return (
    <>
      {(['size', 'colour'] as const).map((key) => (
        <label key={key} className="block text-xs text-muted">
          <span className="mb-1 block">{key === 'size' ? 'Size' : 'Colour'}</span>
          <input value={variant.option_values[key] ?? ''} onChange={(e) => setOption(key, e.target.value)} className={field} />
        </label>
      ))}
      <label className="block text-xs text-muted">
        <span className="mb-1 block">RRP (GBP)</span>
        <input type="number" step="0.01" min="0" value={variant.compare_at_gbp ?? ''} onChange={(e) => onChange({ compare_at_gbp: e.target.value ? Number(e.target.value) : null })} className={field} />
      </label>
      <label className="block text-xs text-muted">
        <span className="mb-1 block">Weight (g)</span>
        <input type="number" min="0" value={variant.weight_grams ?? ''} onChange={(e) => onChange({ weight_grams: e.target.value ? Number(e.target.value) : null })} className={field} />
      </label>
      <label className="block text-xs text-muted">
        <span className="mb-1 block">Delivery class</span>
        <select value={variant.shipping_class} onChange={(e) => onChange({ shipping_class: e.target.value })} className={field}>
          {!SHIPPING_CLASSES.some((c) => c.value === variant.shipping_class) && <option value={variant.shipping_class}>{variant.shipping_class || 'Choose'}</option>}
          {SHIPPING_CLASSES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </label>
    </>
  )
}
