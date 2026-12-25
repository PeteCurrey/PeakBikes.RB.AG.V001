'use client'

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PRODUCT_CSV_COLUMNS } from '@/lib/admin/csv'
import {
  Plus,
  Search,
  Download,
  Upload,
  Copy,
  Edit3,
  Columns3,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react'

interface ProductRow {
  id: string
  slug: string
  name: string
  product_type: string
  subtype: string | null
  status: string
  price_gbp: number
  compare_at_gbp: number | null
  in_stock: boolean
  updated_at: string
  brands?: { id: string; name: string } | null
  categories?: { id: string; name: string } | null
  product_variants?: { id: string; sku: string; stock_count: number; cost_price_gbp?: number }[]
}

/** What we can sell now, across every size and location. */
const unitsOf = (product: ProductRow) => (product.product_variants ?? []).reduce((sum, variant) => sum + (variant.stock_count ?? 0), 0)

export function ProductsManager({
  initialProducts,
  brands,
  categories,
  canWrite,
  canPublish,
  isDbReady,
}: {
  initialProducts: ProductRow[]
  brands: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  canWrite: boolean
  canPublish: boolean
  isDbReady: boolean
}) {
  const router = useRouter()
  const [products, setProducts] = useState<ProductRow[]>(initialProducts)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [brandFilter, setBrandFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState('all')
  const [sortBy, setSortBy] = useState('updated_desc')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [visibleCols, setVisibleCols] = useState({
    type: true,
    brand: true,
    variants: true,
    price: true,
    stock: true,
    status: true,
  })

  // CSV Import state
  const [importOpen, setImportOpen] = useState(false)
  const [csvText, setCsvText] = useState('')
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{
    ok: boolean
    message: string
    errors?: { row: number; field: string; message: string }[]
  } | null>(null)

  const [busyAction, setBusyAction] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = products.filter((p) => {
      if (q) {
        const skuMatch = (p.product_variants ?? []).some((v) => v.sku.toLowerCase().includes(q))
        if (!p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q) && !skuMatch) {
          return false
        }
      }
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (typeFilter !== 'all' && p.product_type !== typeFilter) return false
      if (brandFilter !== 'all' && p.brands?.id !== brandFilter) return false
      if (categoryFilter !== 'all' && p.categories?.id !== categoryFilter) return false
      if (stockFilter === 'in_stock' && unitsOf(p) === 0) return false
      if (stockFilter === 'out_of_stock' && unitsOf(p) > 0) return false
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return Number(a.price_gbp) - Number(b.price_gbp)
      if (sortBy === 'price_desc') return Number(b.price_gbp) - Number(a.price_gbp)
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name)
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    })
  }, [products, query, statusFilter, typeFilter, brandFilter, categoryFilter, stockFilter, sortBy])

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(filtered.map((p) => p.id))
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleBulk = async (action: 'publish' | 'unpublish' | 'archive') => {
    if (selectedIds.length === 0) return
    setBusyAction(action)
    const res = await fetch('/api/admin/products/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productIds: selectedIds, action }),
    })
    setBusyAction(null)
    if (res.ok) {
      const nextStatus = action === 'publish' ? 'published' : action === 'unpublish' ? 'draft' : 'archived'
      setProducts((prev) =>
        prev.map((p) => (selectedIds.includes(p.id) ? { ...p, status: nextStatus } : p))
      )
      setSelectedIds([])
      router.refresh()
    }
  }

  const handleDuplicate = async (id: string) => {
    setBusyAction(`dup:${id}`)
    const res = await fetch(`/api/admin/products/${id}/duplicate`, { method: 'POST' })
    setBusyAction(null)
    if (res.ok) {
      const data = await res.json()
      if (data.product?.id) {
        router.push(`/admin/products/${data.product.id}`)
      }
      router.refresh()
    }
  }

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setImporting(true)
    setImportResult(null)
    const res = await fetch('/api/admin/products/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv: csvText }),
    })
    const data = await res.json()
    setImporting(false)
    if (res.ok && data.ok) {
      setImportResult({
        ok: true,
        message: `Imported successfully: ${data.createdCount} created, ${data.updatedCount} updated.`,
      })
      router.refresh()
    } else {
      setImportResult({
        ok: false,
        message: data.error || 'Import failed.',
        errors: data.errors,
      })
    }
  }

  const statusBadge = (status: string) => {
    if (status === 'published') return 'text-success bg-success/10 border-success/30'
    if (status === 'scheduled') return 'text-brand bg-brand/10 border-brand/30'
    if (status === 'archived') return 'text-muted bg-surface border-line'
    return 'text-amber-800 bg-amber-500/10 border-amber-500/30'
  }

  return (
    <div className="space-y-4 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl text-ink tracking-tight">Products Catalogue</h1>
          <p className="text-xs text-muted mt-0.5">
            {filtered.length} product(s) · Specialist bicycles, components, and accessories
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* A file download from an API route, so <Link> client navigation does not apply */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/admin/products/export"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-line text-xs text-body hover:text-ink"
          >
            <Download size={13} />
            <span>Export CSV</span>
          </a>
          {canWrite && (
            <>
              <button
                onClick={() => {
                  setImportOpen(true)
                  setImportResult(null)
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-line text-xs text-body hover:text-ink"
              >
                <Upload size={13} />
                <span>Import CSV</span>
              </button>
              <Link
                href="/admin/products/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand text-white text-xs font-normal hover:bg-brand-dark"
              >
                <Plus size={14} />
                <span>Add Product</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-3 rounded-lg bg-surface border border-line flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, slug, or SKU..."
            className="w-full pl-8 pr-3 py-1.5 rounded bg-page border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-brand"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Types</option>
          <option value="bicycle">Bicycles</option>
          <option value="component">Components</option>
          <option value="accessory">Accessories</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
          <option value="archived">Archived</option>
        </select>

        <select
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="all">All Stock</option>
          <option value="in_stock">In Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body"
        >
          <option value="updated_desc">Recently Updated</option>
          <option value="name_asc">Name (A–Z)</option>
          <option value="price_asc">Price (Low–High)</option>
          <option value="price_desc">Price (High–Low)</option>
        </select>

        {/* Customisable Columns */}
        <div className="relative">
          <button
            onClick={() => setColumnsOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-page border border-line text-xs text-body hover:text-ink"
          >
            <Columns3 size={13} />
            <span>Columns</span>
          </button>
          {columnsOpen && (
            <div className="absolute right-0 mt-1 w-44 p-2 rounded bg-surface border border-line shadow-xl z-20 space-y-1">
              {Object.entries(visibleCols).map(([col, checked]) => (
                <label key={col} className="flex items-center gap-2 px-1.5 py-1 text-xs text-body cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setVisibleCols((prev) => ({ ...prev, [col]: !checked }))
                    }
                  />
                  <span className="capitalize">{col}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && canPublish && (
        <div className="px-4 py-2.5 rounded-lg bg-brand/10 border border-brand/30 flex items-center justify-between text-xs">
          <span className="text-ink">{selectedIds.length} product(s) selected</span>
          <div className="flex items-center gap-2">
            <button
              disabled={busyAction !== null}
              onClick={() => handleBulk('publish')}
              className="px-2.5 py-1 rounded bg-success/15 border border-success/30 text-success hover:bg-success/25"
            >
              Bulk Publish
            </button>
            <button
              disabled={busyAction !== null}
              onClick={() => handleBulk('unpublish')}
              className="px-2.5 py-1 rounded bg-surface border border-line text-body hover:text-ink"
            >
              Move to Draft
            </button>
            <button
              disabled={busyAction !== null}
              onClick={() => handleBulk('archive')}
              className="px-2.5 py-1 rounded bg-rose-500/10 border border-rose-500/30 text-rose-700 hover:bg-rose-500/20"
            >
              Archive
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        {!isDbReady ? (
          <div className="p-6 text-xs text-body space-y-1">
            <div>Catalogue tables not yet created in Supabase.</div>
            <div className="text-muted">
              Apply <code className="text-ink">202612210000_base_schema.sql</code> and{' '}
              <code className="text-ink">202612210003_catalogue_merchandising.sql</code> to
              manage live products, variants, and SKUs.
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-xs text-muted">
            No products match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="px-3 py-2.5 w-8">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filtered.length && filtered.length > 0}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="px-3 py-2.5">Product</th>
                  {visibleCols.type && <th className="px-3 py-2.5">Type</th>}
                  {visibleCols.brand && <th className="px-3 py-2.5">Brand</th>}
                  {visibleCols.variants && <th className="px-3 py-2.5">Variants</th>}
                  {visibleCols.price && <th className="px-3 py-2.5">Price</th>}
                  {visibleCols.stock && <th className="px-3 py-2.5">Stock</th>}
                  {visibleCols.status && <th className="px-3 py-2.5">Status</th>}
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((p) => {
                  const totalStock = unitsOf(p)
                  return (
                    <tr key={p.id} className="hover:bg-sunken/40">
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleSelect(p.id)}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="text-ink hover:text-brand"
                        >
                          {p.name}
                        </Link>
                        <div className="text-xs text-muted font-mono">/{p.slug}</div>
                      </td>
                      {visibleCols.type && (
                        <td className="px-3 py-2.5 capitalize text-body">
                          {p.product_type}
                          {p.subtype ? ` · ${p.subtype}` : ''}
                        </td>
                      )}
                      {visibleCols.brand && (
                        <td className="px-3 py-2.5 text-body">{p.brands?.name ?? '—'}</td>
                      )}
                      {visibleCols.variants && (
                        <td className="px-3 py-2.5 text-body">
                          {p.product_variants?.length ?? 0} SKU(s)
                        </td>
                      )}
                      {visibleCols.price && (
                        <td className="px-3 py-2.5 text-ink">
                          £{Number(p.price_gbp).toFixed(2)}
                        </td>
                      )}
                      {visibleCols.stock && (
                        <td className="px-3 py-2.5">
                          <span className={totalStock > 0 ? 'text-success' : 'text-rose-700'}>
                            {totalStock === 0 ? 'None' : `${totalStock} ${totalStock === 1 ? 'unit' : 'units'}`}
                          </span>
                        </td>
                      )}
                      {visibleCols.status && (
                        <td className="px-3 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded border text-xs capitalize ${statusBadge(
                              p.status
                            )}`}
                          >
                            {p.status}
                          </span>
                        </td>
                      )}
                      <td className="px-3 py-2.5 text-right space-x-1 whitespace-nowrap">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-page border border-line text-body hover:text-ink"
                        >
                          <Edit3 size={12} />
                          <span>Edit</span>
                        </Link>
                        {canWrite && (
                          <button
                            onClick={() => handleDuplicate(p.id)}
                            disabled={busyAction === `dup:${p.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-page border border-line text-body hover:text-ink"
                            title="Duplicate product"
                          >
                            <Copy size={12} />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface px-4">
          <div className="w-full max-w-2xl bg-surface border border-line rounded-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base text-ink">Validated CSV Import</h2>
              <button onClick={() => setImportOpen(false)} className="text-body hover:text-ink">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-1 text-xs text-muted">
              <p>
                Items are matched by barcode, then supplier code, then SKU. Never by name. If any row has a problem, nothing is saved. A blank cell never clears what is there.
              </p>
              <details>
                <summary className="cursor-pointer text-body">Columns you can use</summary>
                <p className="pt-1">
                  {PRODUCT_CSV_COLUMNS.join(', ')}. Add <code>option:size</code>, <code>option:colour</code>, <code>spec:Wheel Size</code> or <code>geometry:Reach</code> for details. Put | between images and tags. image_rights is own or supplier.
                </p>
              </details>
            </div>
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <label className="block text-xs text-body">
                Choose a CSV file
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (file) setCsvText(await file.text())
                  }}
                  className="mt-1 block w-full text-xs"
                />
              </label>
              <textarea
                rows={8}
                required
                aria-label="Or paste the rows here"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Or paste the rows here"
                className="w-full p-3 rounded bg-page border border-line text-xs font-mono text-ink focus:outline-none focus:border-brand"
              />
              {importResult && (
                <div
                  className={`p-3 rounded border text-xs space-y-2 ${
                    importResult.ok
                      ? 'bg-success/10 border-success/30 text-success'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {importResult.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                    <span>{importResult.message}</span>
                  </div>
                  {importResult.errors && importResult.errors.length > 0 && (
                    <ul className="list-disc pl-5 space-y-0.5 text-xs">
                      {importResult.errors.map((err, i) => (
                        <li key={i}>
                          {err.row ? `Row ${err.row} (${err.field}): ` : ''}{err.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-3 py-1.5 rounded bg-page border border-line text-xs text-body"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="px-4 py-1.5 rounded bg-brand text-white text-xs font-normal hover:bg-brand-dark disabled:opacity-50"
                >
                  {importing ? 'Validating & Importing...' : 'Validate & Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
