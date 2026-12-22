'use client'

import React, { useState, useMemo, useEffect } from 'react'
import Image from 'next/image'
import {
  Wrench,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ShoppingCart,
  ArrowRight,
  SlidersHorizontal,
  ShieldAlert,
  RotateCcw,
} from 'lucide-react'
import { Link } from '@/lib/next-link'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'
import { useCart } from '@/context/CartContext.jsx'
import {
  BUILDER_SLOTS,
  parseBuilderRequirements,
  recommendInitialBuild,
  summariseBuild,
  type BuilderRequirements,
  type BuilderSelectedItem,
  type BuilderSlotKey,
} from '@/lib/chatbot/builder'
import { evaluateComponentCompatibility, type CompatibilityStatus } from '@/lib/chatbot/compatibility'
import { formatVatDisplayPrice } from '@/lib/pricing/vat'
import { VatToggle } from '@/components/pricing/VatToggle'
import type { StorefrontProduct } from '@/lib/storefront/catalogue'

function CompatBadge({ status }: { status: CompatibilityStatus }) {
  if (status === 'COMPATIBLE') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-display uppercase tracking-wider text-emerald-300">
        <CheckCircle2 size={11} /> Compatible
      </span>
    )
  }
  if (status === 'INCOMPATIBLE') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-[10px] font-display uppercase tracking-wider text-rose-300">
        <AlertTriangle size={11} /> Incompatible
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-display uppercase tracking-wider text-amber-200">
      <HelpCircle size={11} /> Unverified
    </span>
  )
}

export default function UnifiedBikeBuilder() {
  const { products } = useStorefrontCatalogue() as { products: StorefrontProduct[] }
  const { addToCart, openCart } = useCart() as {
    addToCart: (product: StorefrontProduct, qty?: number, size?: string) => void
    openCart: () => void
  }

  const [prompt, setPrompt] = useState('')
  const [requirements, setRequirements] = useState<BuilderRequirements>({
    discipline: 'Trail',
    budgetGbp: 4500,
    frameSize: 'M',
    suspensionPreference: 'full-suspension',
  })

  const bikes = useMemo(
    () => products.filter((p) => ['Full Suspension', 'Hardtail', 'Electric MTB'].includes(p.category)),
    [products]
  )

  const initialSummary = useMemo(
    () => recommendInitialBuild(products, requirements),
    [products, requirements]
  )

  const [selectedBaseSlug, setSelectedBaseSlug] = useState<string | null>(
    () => initialSummary.baseBike?.slug || bikes[0]?.slug || null
  )
  const [selectedSlotSlugs, setSelectedSlotSlugs] = useState<Partial<Record<BuilderSlotKey, string>>>(() => {
    const map: Partial<Record<BuilderSlotKey, string>> = {}
    for (const c of initialSummary.components) {
      map[c.slot] = c.product.slug
    }
    return map
  })

  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [basketConfirmed, setBasketConfirmed] = useState(false)
  const [vatMode, setVatMode] = useState<'inc_vat' | 'exc_vat'>('inc_vat')
  const [canToggleVat, setCanToggleVat] = useState(false)
  const [excludeIncompleteSpecs, setExcludeIncompleteSpecs] = useState(false)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [savingBuild, setSavingBuild] = useState(false)

  useEffect(() => {
    let active = true
    fetch('/api/pricing/vat-permission')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.canToggleVat) setCanToggleVat(true)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const formatPrice = (grossGbp: number) => {
    const { displayGbp, label } = formatVatDisplayPrice({ grossGbp, mode: canToggleVat ? vatMode : 'inc_vat' })
    return `£${displayGbp.toLocaleString()} ${label}`
  }

  const baseBike = useMemo(
    () => bikes.find((b) => b.slug === selectedBaseSlug) || bikes[0] || null,
    [bikes, selectedBaseSlug]
  )

  const selectedComponents = useMemo<BuilderSelectedItem[]>(() => {
    const list: BuilderSelectedItem[] = []
    for (const slot of BUILDER_SLOTS) {
      const slug = selectedSlotSlugs[slot.key]
      if (!slug) continue
      const prod = products.find((p) => p.slug === slug)
      if (!prod) continue
      list.push({
        slot: slot.key,
        slotLabel: slot.label,
        product: prod,
        compatibility: evaluateComponentCompatibility(baseBike, prod),
      })
    }
    return list
  }, [selectedSlotSlugs, products, baseBike])

  const summary = useMemo(
    () => summariseBuild(requirements, baseBike, selectedComponents),
    [requirements, baseBike, selectedComponents]
  )

  const handleSaveBuild = async () => {
    if (!baseBike) return
    setSavingBuild(true)
    setSaveStatus(null)
    try {
      const status = summary.hasIncompatibleItems
        ? 'INCOMPATIBLE'
        : summary.hasUnverifiedItems
        ? 'UNVERIFIED'
        : 'COMPATIBLE'
      const res = await fetch('/api/builder/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${requirements.discipline || 'Trail'} Build (${baseBike.name})`,
          discipline: requirements.discipline || null,
          frameSize: requirements.frameSize || 'M',
          budgetGbp: requirements.budgetGbp ?? null,
          baseBikeSlug: baseBike.slug,
          componentSlugs: summary.components.map((c) => c.product.slug),
          estimatedTotalGbp: summary.estimatedTotalGbp,
          compatibilityStatus: status,
        }),
      })
      if (res.status === 401) {
        setSaveStatus('Sign in to your Peak Bikes account (/login) to save custom builds.')
        return
      }
      const data = await res.json()
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Could not save build.')
      }
      setSaveStatus('Build saved to your Peak Bikes account.')
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : 'Save failed.')
    } finally {
      setSavingBuild(false)
    }
  }

  const handleApplyPrompt = (e: React.FormEvent) => {
    e.preventDefault()
    if (!prompt.trim()) return
    const nextReqs = parseBuilderRequirements(prompt, requirements)
    setRequirements(nextReqs)
    const nextRec = recommendInitialBuild(products, nextReqs)
    if (nextRec.baseBike) setSelectedBaseSlug(nextRec.baseBike.slug)
    const map: Partial<Record<BuilderSlotKey, string>> = {}
    for (const c of nextRec.components) {
      map[c.slot] = c.product.slug
    }
    setSelectedSlotSlugs(map)
    setBasketConfirmed(false)
  }

  const handleResetBuild = () => {
    const defaultReqs: BuilderRequirements = {
      discipline: 'Trail',
      budgetGbp: 4500,
      frameSize: 'M',
      suspensionPreference: 'full-suspension',
    }
    setRequirements(defaultReqs)
    setPrompt('')
    const rec = recommendInitialBuild(products, defaultReqs)
    setSelectedBaseSlug(rec.baseBike?.slug || null)
    const map: Partial<Record<BuilderSlotKey, string>> = {}
    for (const c of rec.components) {
      map[c.slot] = c.product.slug
    }
    setSelectedSlotSlugs(map)
    setBasketConfirmed(false)
  }

  const eligibleItemsForBasket = useMemo(() => {
    const items: { product: StorefrontProduct; size: string }[] = []
    if (baseBike && baseBike.inStock && (baseBike.stockCount ?? 1) > 0) {
      items.push({ product: baseBike, size: requirements.frameSize || 'M' })
    }
    for (const c of summary.components) {
      if (
        c.product.inStock &&
        (c.product.stockCount ?? 1) > 0 &&
        c.compatibility?.overallStatus !== 'INCOMPATIBLE'
      ) {
        items.push({ product: c.product, size: 'One Size' })
      }
    }
    return items
  }, [baseBike, summary.components, requirements.frameSize])

  const handleConfirmAddToBasket = () => {
    for (const item of eligibleItemsForBasket) {
      addToCart(item.product, 1, item.size)
    }
    setShowConfirmModal(false)
    setBasketConfirmed(true)
    openCart()
  }

  return (
    <div className="pt-[var(--pb-nav-height,112px)] min-h-screen bg-av-canvas text-av-ivory">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Header & Continuity Navigation */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-pb-border pb-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pb-orange/15 border border-pb-orange/35 text-[11px] font-display font-700 uppercase tracking-wider text-pb-orange">
              <Sparkles size={13} /> Unified AI Experience · Bike Builder & Pit Crew
            </div>
            <h1 className="font-display font-900 text-3xl sm:text-4xl uppercase tracking-tight text-av-ivory">
              AI Bike Builder
            </h1>
            <p className="text-sm text-av-mist max-w-2xl">
              Configure a complete mountain bike or upgrade kit from live Peak Bikes inventory with
              verified mechanical compatibility checks and transparent pricing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <VatToggle mode={vatMode} onChange={setVatMode} canToggle={canToggleVat} />
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded bg-av-panel border border-pb-border text-xs text-av-mist cursor-pointer">
              <input
                type="checkbox"
                checked={excludeIncompleteSpecs}
                onChange={(e) => setExcludeIncompleteSpecs(e.target.checked)}
                className="accent-[#2DD4BF]"
              />
              Hide Incomplete-Spec Parts
            </label>
            <button
              type="button"
              onClick={handleResetBuild}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-av-panel border border-pb-border text-xs text-av-mist hover:text-av-ivory transition-colors"
            >
              <RotateCcw size={13} /> Reset Build
            </button>
            <Link
              to="/bikes"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-av-raised border border-pb-border text-xs text-av-ivory hover:border-pb-orange/50 transition-colors"
            >
              Browse All Bikes <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* Natural-Language Prompt Configurator */}
        <form
          onSubmit={handleApplyPrompt}
          className="rounded-lg bg-av-panel border border-pb-border p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='Describe your build, e.g. "I want to build a capable trail bike for around £3,000 in size L"'
              aria-label="Describe your bicycle build requirements"
              className="flex-1 px-3.5 py-2.5 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory placeholder:text-av-graphite focus:outline-none focus:border-pb-orange"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded bg-pb-orange text-av-abyss font-display font-700 text-xs uppercase tracking-wider hover:bg-pb-orange-bright transition-colors shrink-0"
            >
              Configure Build
            </button>
          </div>

          {/* Progressive Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-av-graphite mb-1">
                Discipline
              </label>
              <select
                value={requirements.discipline || 'Trail'}
                onChange={(e) => setRequirements((r) => ({ ...r, discipline: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
              >
                <option value="Trail">Trail</option>
                <option value="Enduro">Enduro</option>
                <option value="Downhill">Downhill</option>
                <option value="XC">XC / Hardtail</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-av-graphite mb-1">
                Target Budget (£)
              </label>
              <input
                type="number"
                min={300}
                max={15000}
                step={100}
                value={requirements.budgetGbp ?? 4500}
                onChange={(e) =>
                  setRequirements((r) => ({ ...r, budgetGbp: Number(e.target.value) || 3000 }))
                }
                className="w-full px-2.5 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-av-graphite mb-1">
                Frame Size
              </label>
              <select
                value={requirements.frameSize || 'M'}
                onChange={(e) =>
                  setRequirements((r) => ({
                    ...r,
                    frameSize: e.target.value as BuilderRequirements['frameSize'],
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
              >
                <option value="S">S (5&apos;2&quot;–5&apos;6&quot;)</option>
                <option value="M">M (5&apos;6&quot;–5&apos;10&quot;)</option>
                <option value="L">L (5&apos;10&quot;–6&apos;2&quot;)</option>
                <option value="XL">XL (6&apos;2&quot;–6&apos;6&quot;)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-av-graphite mb-1">
                Bike Platform
              </label>
              <select
                value={requirements.suspensionPreference || 'full-suspension'}
                onChange={(e) =>
                  setRequirements((r) => ({
                    ...r,
                    suspensionPreference: e.target.value as BuilderRequirements['suspensionPreference'],
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded bg-av-canvas border border-pb-border text-xs text-av-ivory"
              >
                <option value="full-suspension">Full Suspension</option>
                <option value="hardtail">Hardtail MTB</option>
                <option value="electric">Electric MTB (e-MTB)</option>
              </select>
            </div>
          </div>
        </form>

        {/* Main Grid: Base Bike + Component Slots (Left) | Build Summary & Commerce (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Configuration Slots */}
          <div className="lg:col-span-8 space-y-5">
            {/* Base Bike Selector */}
            <div className="rounded-lg bg-av-panel border border-pb-border p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-display font-700 uppercase tracking-wider text-pb-orange">
                  <SlidersHorizontal size={14} /> 1. Base Bike / Frame Platform
                </div>
                {baseBike && (
                  <span className="text-xs text-av-mist">
                    {baseBike.inStock && (baseBike.stockCount ?? 1) > 0 ? (
                      <span className="text-emerald-300">In Stock ({baseBike.stockCount})</span>
                    ) : (
                      <span className="text-rose-300">Out of Stock</span>
                    )}
                  </span>
                )}
              </div>

              <select
                value={baseBike?.slug || ''}
                onChange={(e) => {
                  setSelectedBaseSlug(e.target.value)
                  setBasketConfirmed(false)
                }}
                aria-label="Select base bicycle"
                className="w-full px-3 py-2.5 rounded bg-av-canvas border border-pb-border text-sm text-av-ivory"
              >
                {bikes.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name} — £{b.price.toLocaleString()} ({b.category}
                    {b.travel ? `, ${b.travel}` : ''}
                    {b.wheelSize ? `, ${b.wheelSize}` : ''})
                  </option>
                ))}
              </select>

              {baseBike && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-2">
                  <Image
                    src={baseBike.image}
                    alt={baseBike.name}
                    width={112}
                    height={96}
                    className="w-full sm:w-28 h-24 object-cover rounded bg-av-canvas shrink-0"
                  />
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="text-sm font-medium text-av-ivory">{baseBike.name}</div>
                    <p className="text-xs text-av-mist line-clamp-2">{baseBike.description}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-av-graphite pt-1">
                      <span className="text-av-ivory font-display font-700">
                        £{baseBike.price.toLocaleString()}
                      </span>
                      {baseBike.wheelSize && <span>Wheel: {baseBike.wheelSize}</span>}
                      {baseBike.travel && <span>Travel: {baseBike.travel}</span>}
                      {baseBike.frameMaterial && <span>Frame: {baseBike.frameMaterial}</span>}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Component & Accessory Slots */}
            <div className="rounded-lg bg-av-panel border border-pb-border p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-display font-700 uppercase tracking-wider text-pb-orange">
                <Wrench size={14} /> 2. Components & Upgrades (Verified Compatibility)
              </div>

              <div className="space-y-3">
                {BUILDER_SLOTS.map((slot) => {
                  const options = products.filter((p) => {
                    if (!slot.subcategories.includes((p.subcategory || '').toLowerCase())) return false
                    if (!excludeIncompleteSpecs) return true
                    return Object.keys(p.specs || {}).length >= 3
                  })
                  if (options.length === 0) return null
                  const selectedSlug = selectedSlotSlugs[slot.key] || ''
                  const selectedProd = options.find((o) => o.slug === selectedSlug) || null
                  const compat = selectedProd
                    ? evaluateComponentCompatibility(baseBike, selectedProd)
                    : null

                  return (
                    <div
                      key={slot.key}
                      className="p-3.5 rounded-md bg-av-canvas border border-pb-border space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`slot-${slot.key}`}
                          className="text-xs font-medium text-av-ivory"
                        >
                          {slot.label}
                        </label>
                        {compat && <CompatBadge status={compat.overallStatus} />}
                      </div>

                      <select
                        id={`slot-${slot.key}`}
                        value={selectedSlug}
                        onChange={(e) => {
                          const val = e.target.value
                          setSelectedSlotSlugs((prev) => ({
                            ...prev,
                            [slot.key]: val || undefined,
                          }))
                          setBasketConfirmed(false)
                        }}
                        className="w-full px-3 py-2 rounded bg-av-panel border border-pb-border text-xs text-av-ivory"
                      >
                        <option value="">None (use stock spec)</option>
                        {options.map((opt) => (
                          <option key={opt.slug} value={opt.slug}>
                            {opt.name} — £{opt.price.toLocaleString()}{' '}
                            {opt.inStock && (opt.stockCount ?? 1) > 0 ? '(In Stock)' : '(Out of Stock)'}
                          </option>
                        ))}
                      </select>

                      {selectedProd && compat && (
                        <div className="flex items-start gap-3 pt-1">
                          <Image
                            src={selectedProd.image}
                            alt={selectedProd.name}
                            width={48}
                            height={40}
                            className="w-12 h-10 object-cover rounded bg-av-panel shrink-0"
                          />
                          <div className="text-[11px] text-av-mist space-y-1">
                            <div>{compat.explanation}</div>
                            {compat.overallStatus !== 'COMPATIBLE' && (
                              <div className="text-amber-200/90">{compat.safetyNote}</div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right: Live Build Summary & Explicit Basket Confirmation */}
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
            <div className="rounded-lg bg-av-panel border border-pb-border p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-pb-border pb-3">
                <h2 className="text-sm font-display font-700 uppercase tracking-wider text-av-ivory">
                  Build Summary
                </h2>
                <span className="text-xs text-av-graphite">
                  Size {requirements.frameSize || 'M'}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {baseBike && (
                  <div className="flex justify-between gap-2 text-av-ivory">
                    <span className="truncate">{baseBike.name}</span>
                    <span className="font-display font-700 shrink-0">
                      £{baseBike.price.toLocaleString()}
                    </span>
                  </div>
                )}
                {summary.components.map((c) => (
                  <div key={c.slot} className="flex justify-between gap-2 text-av-mist">
                    <span className="truncate">+ {c.product.name}</span>
                    <span className="shrink-0">£{c.product.price.toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-pb-border pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-av-mist">
                  <span>Components Subtotal</span>
                  <span>£{summary.subtotalGbp.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-av-mist">
                  <span>Estimated UK Delivery</span>
                  <span>
                    {summary.estimatedDeliveryGbp === 0
                      ? 'Free (£50+)'
                      : `£${summary.estimatedDeliveryGbp.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-display font-700 text-av-ivory pt-1">
                  <span>Estimated Total</span>
                  <span>{formatPrice(summary.estimatedTotalGbp)}</span>
                </div>
                {summary.remainingBudgetGbp != null && (
                  <div
                    className={`text-[11px] pt-1 ${
                      summary.remainingBudgetGbp >= 0 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {summary.remainingBudgetGbp >= 0
                      ? `£${summary.remainingBudgetGbp.toLocaleString()} remaining in your £${requirements.budgetGbp?.toLocaleString()} budget`
                      : `£${Math.abs(summary.remainingBudgetGbp).toLocaleString()} over your £${requirements.budgetGbp?.toLocaleString()} target budget`}
                  </div>
                )}
              </div>

              {(summary.hasIncompatibleItems || summary.hasUnverifiedItems || summary.hasOutOfStockItems) && (
                <div className="p-3 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-medium">
                    <ShieldAlert size={13} /> Build Review Notices
                  </div>
                  {summary.hasIncompatibleItems && (
                    <p>• Incompatible components are excluded from basket addition.</p>
                  )}
                  {summary.hasUnverifiedItems && (
                    <p>• Some items have UNVERIFIED specs — confirm with our Pit Crew mechanics.</p>
                  )}
                  {summary.hasOutOfStockItems && (
                    <p>• Out-of-stock items cannot be added to your basket.</p>
                  )}
                </div>
              )}

              <p className="text-[11px] text-av-graphite leading-relaxed">
                {summary.pricingDisclaimer}
              </p>

              <button
                type="button"
                disabled={eligibleItemsForBasket.length === 0}
                onClick={() => setShowConfirmModal(true)}
                className="w-full py-2.5 rounded bg-pb-orange text-av-abyss font-display font-700 text-xs uppercase tracking-wider hover:bg-pb-orange-bright transition-colors flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <ShoppingCart size={15} /> Review & Add to Basket ({eligibleItemsForBasket.length})
              </button>

              <button
                type="button"
                disabled={!baseBike || savingBuild}
                onClick={handleSaveBuild}
                className="w-full py-2 rounded bg-av-raised border border-pb-border text-av-ivory text-xs uppercase tracking-wider hover:border-pb-orange/50 transition-colors disabled:opacity-40"
              >
                {savingBuild ? 'Saving Build...' : 'Save Build to Account'}
              </button>

              {saveStatus && (
                <div className="p-2.5 rounded bg-av-canvas border border-pb-border text-[11px] text-av-mist">
                  {saveStatus}
                </div>
              )}

              {basketConfirmed && (
                <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 size={14} /> Eligible items added to your Peak Bikes basket.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Explicit Customer Confirmation Modal before modifying basket */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-pb-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Bike Build Basket Addition"
        >
          <div className="w-full max-w-md bg-av-panel border border-pb-border rounded-lg p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-display font-700 uppercase tracking-wider text-av-ivory">
              Confirm Build Addition to Basket
            </h3>
            <p className="text-xs text-av-mist leading-relaxed">
              Please confirm you want to add these {eligibleItemsForBasket.length} eligible in-stock
              item(s) to your Peak Bikes basket. Prices and stock are verified live; final payment
              is completed at checkout.
            </p>
            <ul className="space-y-1.5 text-xs text-av-ivory max-h-48 overflow-y-auto border-y border-pb-border py-2.5">
              {eligibleItemsForBasket.map((item) => (
                <li key={item.product.slug} className="flex justify-between gap-2">
                  <span className="truncate">
                    {item.product.name} ({item.size})
                  </span>
                  <span className="shrink-0">£{item.product.price.toLocaleString()}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-3.5 py-2 rounded bg-av-raised border border-pb-border text-xs text-av-mist hover:text-av-ivory"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAddToBasket}
                className="px-4 py-2 rounded bg-pb-orange text-av-abyss font-display font-700 text-xs uppercase tracking-wider hover:bg-pb-orange-bright"
              >
                Confirm & Add to Basket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
