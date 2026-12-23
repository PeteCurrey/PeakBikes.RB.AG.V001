'use client'

import { isPublicBrand } from '@/config/facts'
import React, { useState, useMemo, useEffect, useRef } from 'react'
import Image from 'next/image'
import {
  Wrench,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ShoppingCart,
  ArrowRight,
  SlidersHorizontal,
  ShieldAlert,
  RotateCcw,
  Bike,
  Compass,
  Bookmark,
  Trash2,
  MessageCircle,
  ChevronRight,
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

type BuilderJourney = 'complete' | 'upgrade' | 'choose'

interface SavedBuildRecord {
  id: string
  title: string
  discipline: string | null
  frame_size: string | null
  budget_gbp: number | null
  base_bike_slug: string
  component_slugs: string[]
  estimated_total_gbp: number
  compatibility_status: string
  created_at: string
}

function CompatBadge({ status }: { status: CompatibilityStatus }) {
  if (status === 'COMPATIBLE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-emerald-50 border border-emerald-300 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
        <CheckCircle2 size={12} aria-hidden="true" /> Specs Match
      </span>
    )
  }
  if (status === 'INCOMPATIBLE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-red-50 border border-red-300 text-[11px] font-semibold uppercase tracking-wide text-red-800">
        <AlertTriangle size={12} aria-hidden="true" /> Not Compatible
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-amber-50 border border-amber-300 text-[11px] font-semibold uppercase tracking-wide text-amber-900">
      <HelpCircle size={12} aria-hidden="true" /> Needs Checking
    </span>
  )
}

export default function UnifiedBikeBuilder() {
  const { products: catalogue } = useStorefrontCatalogue() as { products: StorefrontProduct[] }
  const products = useMemo(() => catalogue.filter((p) => isPublicBrand(p.brand)), [catalogue])
  const { addToCart, openCart } = useCart() as {
    addToCart: (product: StorefrontProduct, qty?: number, size?: string | null, explicitVariant?: any) => boolean
    openCart: () => void
  }

  const [journey, setJourney] = useState<BuilderJourney>('complete')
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

  const [activeSlotKey, setActiveSlotKey] = useState<BuilderSlotKey>(BUILDER_SLOTS[0]?.key || 'forks')
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [basketConfirmed, setBasketConfirmed] = useState(false)
  const [vatMode, setVatMode] = useState<'inc_vat' | 'exc_vat'>('inc_vat')
  const [canToggleVat, setCanToggleVat] = useState(false)
  const [excludeIncompleteSpecs, setExcludeIncompleteSpecs] = useState(false)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [savingBuild, setSavingBuild] = useState(false)
  const [savedBuilds, setSavedBuilds] = useState<SavedBuildRecord[]>([])

  const configSectionRef = useRef<HTMLDivElement | null>(null)
  const summarySectionRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/pricing/vat-permission')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.canToggleVat) setCanToggleVat(true)
      })
      .catch(() => {})

    fetch('/api/builder/builds')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.ok && Array.isArray(d.builds)) {
          setSavedBuilds(d.builds)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  const formatPrice = (grossGbp: number) => {
    const { displayGbp, label } = formatVatDisplayPrice({
      grossGbp,
      mode: canToggleVat ? vatMode : 'inc_vat',
    })
    return canToggleVat ? `£${displayGbp.toLocaleString()} ${label}` : `£${displayGbp.toLocaleString()}`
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

  const handleSelectJourney = (next: BuilderJourney) => {
    setJourney(next)
    configSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSaveBuild = async () => {
    if (!baseBike) return
    setSavingBuild(true)
    setSaveStatus(null)
    try {
      const status = summary.hasIncompatibleItems
        ? 'INCOMPATIBLE'
        : summary.hasUnverifiedItems || summary.components.length === 0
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
        setSaveStatus('Sign in to your Peak Bikes account to save custom builds.')
        return
      }
      const data = await res.json()
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Could not save build.')
      }
      if (data.build) {
        setSavedBuilds((prev) => [data.build, ...prev].slice(0, 20))
      }
      setSaveStatus('Build saved to your Peak Bikes account.')
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : 'Save failed.')
    } finally {
      setSavingBuild(false)
    }
  }

  const handleRestoreBuild = (build: SavedBuildRecord) => {
    setSelectedBaseSlug(build.base_bike_slug)
    setRequirements((prev) => ({
      ...prev,
      discipline: build.discipline || prev.discipline,
      frameSize: (build.frame_size as BuilderRequirements['frameSize']) || prev.frameSize,
      budgetGbp: build.budget_gbp ?? prev.budgetGbp,
    }))
    const nextSlots: Partial<Record<BuilderSlotKey, string>> = {}
    for (const slug of build.component_slugs || []) {
      const prod = products.find((p) => p.slug === slug)
      if (!prod) continue
      const matchingSlot = BUILDER_SLOTS.find((s) =>
        s.subcategories.includes((prod.subcategory || '').toLowerCase())
      )
      if (matchingSlot) {
        nextSlots[matchingSlot.key] = prod.slug
      }
    }
    setSelectedSlotSlugs(nextSlots)
    setBasketConfirmed(false)
    setSaveStatus(`Restored "${build.title}".`)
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
    setSaveStatus(null)
  }

  const handleAskPitCrew = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('pb:open-pit-crew', {
          detail: {
            prompt: baseBike
              ? `Can you check compatibility and component choices for my ${baseBike.name} build?`
              : 'Help me choose the right mountain bike and components for my riding.',
          },
        })
      )
    }
  }

  const eligibleItemsForBasket = useMemo(() => {
    const items: { product: StorefrontProduct; size: string | null }[] = []
    if (baseBike && baseBike.inStock && (baseBike.stockCount ?? 1) > 0) {
      items.push({ product: baseBike, size: baseBike.variants.length > 1 ? requirements.frameSize || null : null })
    }
    for (const c of summary.components) {
      if (
        c.product.inStock &&
        (c.product.stockCount ?? 1) > 0 &&
        c.compatibility?.overallStatus !== 'INCOMPATIBLE'
      ) {
        items.push({ product: c.product, size: null })
      }
    }
    return items
  }, [baseBike, summary.components, requirements.frameSize])

  const [notAdded, setNotAdded] = useState<StorefrontProduct[]>([])

  const handleConfirmAddToBasket = () => {
    const missed = eligibleItemsForBasket.filter((item) => !addToCart(item.product, 1, item.size))
    setNotAdded(missed.map((item) => item.product))
    setShowConfirmModal(false)
    const added = missed.length < eligibleItemsForBasket.length
    setBasketConfirmed(added)
    if (added) openCart()
  }

  // An empty build has nothing to compare, so it gets no badge.
  const hasPartsToCheck = Boolean(baseBike) && summary.components.length > 0
  const overallCompatibilityStatus: CompatibilityStatus = summary.hasIncompatibleItems
    ? 'INCOMPATIBLE'
    : summary.hasUnverifiedItems
    ? 'UNVERIFIED'
    : 'COMPATIBLE'

  const activeSlot = BUILDER_SLOTS.find((s) => s.key === activeSlotKey) || BUILDER_SLOTS[0]

  return (
    <div className="pt-32 sm:pt-[var(--pb-nav-height,112px)] min-h-screen bg-[#F7F7F5] text-[#17191B] pb-24 lg:pb-12">
      {/* Editorial Hero Header */}
      <section className="bg-white border-b border-[#E5E5E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4A6B4E]">
                Bike Builder
              </p>
              <h1 className="text-3xl sm:text-5xl font-light tracking-tight text-[#17191B] leading-[1.08]">
                Plan Your Bike
              </h1>
              <p className="text-base sm:text-lg text-[#373B3E] leading-relaxed">
                Choose a bike and parts from our catalogue. We compare the specifications we have
                recorded and show what still needs checking.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <VatToggle mode={vatMode} onChange={setVatMode} canToggle={canToggleVat} />
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-xs font-medium text-[#373B3E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeIncompleteSpecs}
                  onChange={(e) => setExcludeIncompleteSpecs(e.target.checked)}
                  className="accent-[#4A6B4E]"
                />
                Hide Incomplete-Spec Parts
              </label>
              <button
                type="button"
                onClick={handleResetBuild}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-white border border-[#E5E5E2] text-xs font-medium text-[#373B3E] hover:border-[#17191B] hover:text-[#17191B] transition-colors"
              >
                <RotateCcw size={13} /> Reset Build
              </button>
              <Link
                to="/bikes/all"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-[#17191B] text-white text-xs font-medium hover:bg-[#373B3E] transition-colors"
              >
                Continue Shopping <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {/* Three Starting Journeys */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            <button
              type="button"
              onClick={() => handleSelectJourney('complete')}
              className={`text-left p-5 rounded-[4px] border transition-all ${
                journey === 'complete'
                  ? 'bg-[#F7F7F5] border-[#4A6B4E] ring-1 ring-[#4A6B4E]'
                  : 'bg-white border-[#E5E5E2] hover:border-[#17191B]/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4A6B4E]">
                  <Bike size={15} /> Complete Build
                </span>
                <ChevronRight size={15} className="text-[#74787B]" />
              </div>
              <h2 className="text-base font-light text-[#17191B] mb-1">Build a Complete Bike</h2>
              <p className="text-xs text-[#373B3E] leading-relaxed">
                Start with a frame or bike platform and configure the components.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectJourney('upgrade')}
              className={`text-left p-5 rounded-[4px] border transition-all ${
                journey === 'upgrade'
                  ? 'bg-[#F7F7F5] border-[#4A6B4E] ring-1 ring-[#4A6B4E]'
                  : 'bg-white border-[#E5E5E2] hover:border-[#17191B]/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4A6B4E]">
                  <Wrench size={15} /> Component Upgrades
                </span>
                <ChevronRight size={15} className="text-[#74787B]" />
              </div>
              <h2 className="text-base font-light text-[#17191B] mb-1">Upgrade My Bike</h2>
              <p className="text-xs text-[#373B3E] leading-relaxed">
                Select an existing bike platform and identify compatible upgrades.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectJourney('choose')}
              className={`text-left p-5 rounded-[4px] border transition-all ${
                journey === 'choose'
                  ? 'bg-[#F7F7F5] border-[#4A6B4E] ring-1 ring-[#4A6B4E]'
                  : 'bg-white border-[#E5E5E2] hover:border-[#17191B]/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4A6B4E]">
                  <Compass size={15} /> Guided Setup
                </span>
                <ChevronRight size={15} className="text-[#74787B]" />
              </div>
              <h2 className="text-base font-light text-[#17191B] mb-1">Help Me Choose</h2>
              <p className="text-xs text-[#373B3E] leading-relaxed">
                Start with riding style, discipline, budget and frame size.
              </p>
            </button>
          </div>
        </div>
      </section>

      <div ref={configSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Guided / Natural-Language Configurator */}
        <form
          onSubmit={handleApplyPrompt}
          className="rounded-[4px] bg-white border border-[#E5E5E2] p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='Describe what you ride, e.g. "Capable trail bike around £3,500 in size L"'
              aria-label="Describe your bicycle build requirements"
              className="flex-1 px-3.5 py-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-sm text-[#17191B] placeholder:text-[#74787B] focus:outline-none focus:border-[#4A6B4E]"
            />
            <button
              type="submit"
              className="px-6 py-2.5 rounded-[4px] bg-[#739376] text-[#0A1020] font-semibold text-xs uppercase tracking-wider hover:bg-[#87A88A] transition-colors shrink-0"
            >
              Start My Build
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div>
              <label htmlFor="builder-discipline" className="block text-[11px] font-semibold uppercase tracking-wider text-[#74787B] mb-1">
                Discipline
              </label>
              <select
                id="builder-discipline"
                value={requirements.discipline || 'Trail'}
                onChange={(e) => setRequirements((r) => ({ ...r, discipline: e.target.value }))}
                className="w-full px-3 py-2 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-xs font-medium text-[#17191B]"
              >
                <option value="Trail">Trail</option>
                <option value="Enduro">Enduro</option>
                <option value="Downhill">Downhill</option>
                <option value="XC">XC / Hardtail</option>
              </select>
            </div>

            <div>
              <label htmlFor="builder-budget" className="block text-[11px] font-semibold uppercase tracking-wider text-[#74787B] mb-1">
                Target Budget (£)
              </label>
              <input
                id="builder-budget"
                type="number"
                min={300}
                max={15000}
                step={100}
                value={requirements.budgetGbp ?? 4500}
                onChange={(e) =>
                  setRequirements((r) => ({ ...r, budgetGbp: Number(e.target.value) || 3000 }))
                }
                className="w-full px-3 py-2 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-xs font-medium text-[#17191B]"
              />
            </div>

            <div>
              <label htmlFor="builder-size" className="block text-[11px] font-semibold uppercase tracking-wider text-[#74787B] mb-1">
                Frame Size
              </label>
              <select
                id="builder-size"
                value={requirements.frameSize || 'M'}
                onChange={(e) =>
                  setRequirements((r) => ({
                    ...r,
                    frameSize: e.target.value as BuilderRequirements['frameSize'],
                  }))
                }
                className="w-full px-3 py-2 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-xs font-medium text-[#17191B]"
              >
                <option value="S">S (5&apos;2&quot;–5&apos;6&quot;)</option>
                <option value="M">M (5&apos;6&quot;–5&apos;10&quot;)</option>
                <option value="L">L (5&apos;10&quot;–6&apos;2&quot;)</option>
                <option value="XL">XL (6&apos;2&quot;–6&apos;6&quot;)</option>
              </select>
            </div>

            <div>
              <label htmlFor="builder-platform" className="block text-[11px] font-semibold uppercase tracking-wider text-[#74787B] mb-1">
                Bike Platform
              </label>
              <select
                id="builder-platform"
                value={requirements.suspensionPreference || 'full-suspension'}
                onChange={(e) =>
                  setRequirements((r) => ({
                    ...r,
                    suspensionPreference: e.target.value as BuilderRequirements['suspensionPreference'],
                  }))
                }
                className="w-full px-3 py-2 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-xs font-medium text-[#17191B]"
              >
                <option value="full-suspension">Full Suspension</option>
                <option value="hardtail">Hardtail MTB</option>
                <option value="electric">Electric MTB (e-MTB)</option>
              </select>
            </div>
          </div>
        </form>

        {/* Restore Saved Builds (if signed in & builds exist) */}
        {savedBuilds.length > 0 && (
          <div className="rounded-[4px] bg-white border border-[#E5E5E2] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#17191B]">
              <Bookmark size={14} className="text-[#4A6B4E]" />
              Saved Builds ({savedBuilds.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {savedBuilds.slice(0, 4).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleRestoreBuild(b)}
                  className="px-3 py-1.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-xs font-medium text-[#373B3E] hover:border-[#4A6B4E] hover:text-[#17191B] transition-colors"
                >
                  Restore: {b.title} (£{Number(b.estimated_total_gbp).toLocaleString()})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Two-Column Builder Experience */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Frame Platform & Component Categories */}
          <div className="lg:col-span-8 space-y-5">
            {products.length === 0 && (
              <div className="rounded-[4px] bg-white border border-[#4A6B4E]/35 p-5 space-y-2">
                <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4A6B4E]">
                  <Compass size={13} />
                  <span>Zero-Catalogue Planning Mode</span>
                </div>
                <h2 className="text-base font-light text-[#17191B]">
                  Live product configuration will unlock as bikes and components are published.
                </h2>
                <p className="text-xs text-[#373B3E] leading-relaxed">
                  You can still define your riding discipline, target budget, frame size, and suspension preferences below, or ask Peak Bikes Pit Crew for compatibility and sizing advice.
                </p>
              </div>
            )}

            {/* Base Bike Selector */}
            <div className="rounded-[4px] bg-white border border-[#E5E5E2] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4A6B4E]">
                  <SlidersHorizontal size={14} /> 1. Frame &amp; Bike Platform
                </div>
                {baseBike && (
                  <span className="text-xs font-medium">
                    {baseBike.inStock && (baseBike.stockCount ?? 1) > 0 ? (
                      <span className="text-emerald-700">In Stock ({baseBike.stockCount})</span>
                    ) : (
                      <span className="text-red-700">Out of Stock</span>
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
                className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-sm font-medium text-[#17191B]"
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
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-2 border-t border-[#E5E5E2]/60">
                  <Image
                    src={baseBike.image}
                    alt={baseBike.name}
                    width={140}
                    height={105}
                    className="w-full sm:w-36 h-28 object-cover rounded-[4px] bg-[#F7F7F5] shrink-0"
                  />
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#74787B]">
                      {baseBike.brand}
                    </div>
                    <div className="text-base font-semibold text-[#17191B]">{baseBike.name}</div>
                    <p className="text-xs text-[#373B3E] line-clamp-2">{baseBike.description}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#373B3E] pt-1">
                      <span className="text-[#17191B] font-semibold">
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

            {/* Component Categories & Compatibility */}
            <div className="rounded-[4px] bg-white border border-[#E5E5E2] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4A6B4E]">
                  <Wrench size={14} /> 2. Component Compatibility &amp; Upgrades
                </div>
                <span className="text-xs text-[#74787B]">
                  Compatibility Checked against selected frame
                </span>
              </div>

              {/* Mobile Category Selector Pills */}
              <div className="flex lg:hidden gap-2 overflow-x-auto pb-1 hide-scrollbar">
                {BUILDER_SLOTS.map((slot) => (
                  <button
                    key={slot.key}
                    type="button"
                    onClick={() => setActiveSlotKey(slot.key)}
                    className={`px-3 py-1.5 rounded-[4px] text-xs font-medium whitespace-nowrap border transition-colors ${
                      activeSlot?.key === slot.key
                        ? 'bg-[#17191B] text-white border-[#17191B]'
                        : 'bg-[#F7F7F5] text-[#373B3E] border-[#E5E5E2]'
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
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
                      className={`p-4 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] space-y-3 ${
                        activeSlot?.key === slot.key ? 'block' : 'hidden lg:block'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`slot-${slot.key}`}
                          className="text-sm font-semibold text-[#17191B]"
                        >
                          {slot.label}
                        </label>
                        {compat && <CompatBadge status={compat.overallStatus} />}
                      </div>

                      <div className="flex gap-2">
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
                          className="flex-1 px-3 py-2 rounded-[4px] bg-white border border-[#E5E5E2] text-xs font-medium text-[#17191B]"
                        >
                          <option value="">None (use stock spec)</option>
                          {options.map((opt) => (
                            <option key={opt.slug} value={opt.slug}>
                              {opt.brand} — {opt.name} — £{opt.price.toLocaleString()}{' '}
                              {opt.inStock && (opt.stockCount ?? 1) > 0 ? '(In Stock)' : '(Out of Stock)'}
                            </option>
                          ))}
                        </select>
                        {selectedProd && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSlotSlugs((prev) => ({ ...prev, [slot.key]: undefined }))
                              setBasketConfirmed(false)
                            }}
                            aria-label={`Remove ${selectedProd.name}`}
                            className="px-2.5 py-2 rounded-[4px] bg-white border border-[#E5E5E2] text-[#74787B] hover:text-red-700 hover:border-red-300 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                      {selectedProd && compat && (
                        <div className="flex items-start gap-3 pt-1 bg-white p-3 rounded-[4px] border border-[#E5E5E2]">
                          <Image
                            src={selectedProd.image}
                            alt={selectedProd.name}
                            width={56}
                            height={44}
                            className="w-14 h-11 object-cover rounded-[3px] bg-[#F7F7F5] shrink-0"
                          />
                          <div className="text-xs text-[#373B3E] space-y-1">
                            <div className="font-semibold text-[#17191B]">
                              {selectedProd.brand} · {selectedProd.name}
                            </div>
                            <div>{compat.explanation}</div>
                            {compat.overallStatus !== 'COMPATIBLE' && (
                              <div className="text-amber-800 font-medium">{compat.safetyNote}</div>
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

          {/* RIGHT COLUMN: Your Build Summary & Basket Handoff */}
          <div ref={summarySectionRef} className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
            <div className="rounded-[4px] bg-white border border-[#E5E5E2] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E5E2] pb-3">
                <h2 className="text-base font-light text-[#17191B]">Your Build</h2>
                <span className="text-xs font-medium text-[#74787B]">
                  Size {requirements.frameSize || 'M'}
                </span>
              </div>

              {baseBike && (
                <div className="overflow-hidden rounded-[4px] border border-[#E5E5E2] bg-[#F7F7F5]">
                  <Image
                    src={baseBike.image}
                    alt={baseBike.name}
                    width={400}
                    height={240}
                    className="w-full h-40 object-cover"
                  />
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#74787B]">Compatibility Overview</span>
                {hasPartsToCheck ? (
                  <CompatBadge status={overallCompatibilityStatus} />
                ) : (
                  <span className="text-xs text-[#5C6063]">Add a part to check</span>
                )}
              </div>

              <div className="space-y-2 text-xs">
                {baseBike && (
                  <div className="flex justify-between gap-2 text-[#17191B] font-medium">
                    <span className="truncate">{baseBike.name}</span>
                    <span className="font-semibold shrink-0">
                      £{baseBike.price.toLocaleString()}
                    </span>
                  </div>
                )}
                {summary.components.map((c) => (
                  <div key={c.slot} className="flex justify-between items-center gap-2 text-[#373B3E]">
                    <span className="truncate">+ {c.product.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span>£{c.product.price.toLocaleString()}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSlotSlugs((prev) => ({ ...prev, [c.slot]: undefined }))
                          setBasketConfirmed(false)
                        }}
                        aria-label={`Remove ${c.product.name}`}
                        className="text-[#74787B] hover:text-red-700"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E5E5E2] pt-3 space-y-1.5 text-xs">
                {products.length === 0 || (!baseBike && summary.components.length === 0) ? (
                  <div className="space-y-2 py-1">
                    <div className="flex justify-between text-[#373B3E]">
                      <span>Discipline</span>
                      <span className="font-medium text-[#17191B]">{requirements.discipline || 'Trail'}</span>
                    </div>
                    <div className="flex justify-between text-[#373B3E]">
                      <span>Platform</span>
                      <span className="font-medium text-[#17191B] capitalize">
                        {(requirements.suspensionPreference || 'full-suspension').replace('-', ' ')}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#373B3E]">
                      <span>Target Budget</span>
                      <span className="font-medium text-[#17191B]">
                        £{(requirements.budgetGbp || 4500).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#74787B] pt-2 leading-relaxed">
                      No published products are currently available to price or add to your basket.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-[#373B3E]">
                      <span>Build Subtotal</span>
                      <span>£{summary.subtotalGbp.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-[#373B3E]">
                      <span>Estimated UK Delivery</span>
                      <span>
                        {summary.estimatedDeliveryGbp === 0
                          ? 'Free (£50+)'
                          : `£${summary.estimatedDeliveryGbp.toFixed(2)}`}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-semibold text-[#17191B] pt-1">
                      <span>Estimated Total</span>
                      <span>{formatPrice(summary.estimatedTotalGbp)}</span>
                    </div>
                    {summary.remainingBudgetGbp != null && (
                      <div
                        className={`text-xs font-medium pt-1 ${
                          summary.remainingBudgetGbp >= 0 ? 'text-emerald-700' : 'text-amber-800'
                        }`}
                      >
                        {summary.remainingBudgetGbp >= 0
                          ? `£${summary.remainingBudgetGbp.toLocaleString()} remaining in your £${requirements.budgetGbp?.toLocaleString()} budget`
                          : `£${Math.abs(summary.remainingBudgetGbp).toLocaleString()} over your £${requirements.budgetGbp?.toLocaleString()} target budget`}
                      </div>
                    )}
                  </>
                )}
              </div>

              {(summary.hasIncompatibleItems || summary.hasUnverifiedItems || summary.hasOutOfStockItems) && (
                <div className="p-3 rounded-[4px] bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <ShieldAlert size={14} /> Component Compatibility Notice
                  </div>
                  {summary.hasIncompatibleItems && (
                    <p>• Incompatible components are excluded from basket addition.</p>
                  )}
                  {summary.hasUnverifiedItems && (
                    <p>• Some items need checking — ask Peak Bikes Pit Crew before ordering.</p>
                  )}
                  {summary.hasOutOfStockItems && (
                    <p>• Out-of-stock items cannot be added to your basket.</p>
                  )}
                </div>
              )}

              <p className="text-[11px] text-[#74787B] leading-relaxed">
                {summary.pricingDisclaimer}
              </p>

              {products.length > 0 ? (
                <button
                  type="button"
                  disabled={eligibleItemsForBasket.length === 0}
                  onClick={() => setShowConfirmModal(true)}
                  className="w-full py-3 rounded-[4px] bg-[#739376] text-[#0A1020] font-semibold text-xs uppercase tracking-wider hover:bg-[#87A88A] transition-colors flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  <ShoppingCart size={15} /> Add Build to Basket ({eligibleItemsForBasket.length})
                </button>
              ) : (
                <Link
                  to="/services/workshop-booking"
                  className="w-full py-3 rounded-[4px] bg-[#17191B] text-white font-semibold text-xs uppercase tracking-wider hover:bg-[#4A6B4E] transition-colors flex items-center justify-center gap-2"
                >
                  <Wrench size={15} /> Speak With Chesterfield Workshop
                </Link>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!baseBike || savingBuild}
                  onClick={handleSaveBuild}
                  className="py-2.5 px-3 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-[#17191B] text-xs font-medium hover:border-[#17191B] transition-colors disabled:opacity-40"
                >
                  {savingBuild ? 'Saving...' : 'Save Build'}
                </button>
                <button
                  type="button"
                  onClick={handleAskPitCrew}
                  className="py-2.5 px-3 rounded-[4px] bg-[#D9E2D4]/60 border border-[#D9E2D4] text-[#17191B] text-xs font-medium hover:bg-[#D9E2D4] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <MessageCircle size={13} /> Ask Pit Crew
                </button>
              </div>

              {saveStatus && (
                <div className="p-2.5 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-xs text-[#373B3E]">
                  {saveStatus}
                </div>
              )}

              {basketConfirmed && (
                <div className="p-2.5 rounded-[4px] bg-emerald-50 border border-emerald-300 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 size={14} /> Eligible items added to your Peak Bikes basket.
                </div>
              )}
              {notAdded.length > 0 && (
                <div role="alert" className="p-2.5 rounded-[4px] bg-amber-50 border border-amber-400 text-sm text-amber-900">
                  Not added, because we need you to choose a size or option:{' '}
                  {notAdded.map((p, i) => (
                    <React.Fragment key={p.id}>
                      {i > 0 && ', '}
                      <Link href={`/products/${p.slug}`} className="underline">{p.name}</Link>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Persistent Unobtrusive Mobile Build Total Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white border-t border-[#E5E5E2] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
        <div className="min-w-0">
          <div className="text-[11px] text-[#74787B] uppercase tracking-wider font-semibold">
            Your Build ({eligibleItemsForBasket.length} items)
          </div>
          <div className="text-base font-semibold text-[#17191B] truncate">
            {formatPrice(summary.estimatedTotalGbp)}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => summarySectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="px-3 py-2 rounded-[4px] border border-[#E5E5E2] text-xs font-medium text-[#17191B]"
          >
            Summary
          </button>
          <button
            type="button"
            disabled={eligibleItemsForBasket.length === 0}
            onClick={() => setShowConfirmModal(true)}
            className="px-4 py-2 rounded-[4px] bg-[#739376] text-[#0A1020] text-xs font-semibold uppercase tracking-wider disabled:opacity-40"
          >
            Add ({eligibleItemsForBasket.length})
          </button>
        </div>
      </div>

      {/* Explicit Customer Confirmation Modal before modifying basket */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#17191B]/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Bike Build Basket Addition"
        >
          <div className="w-full max-w-md bg-white border border-[#E5E5E2] rounded-[4px] p-5 space-y-4 shadow-2xl text-[#17191B]">
            <h3 className="text-base font-light">Confirm Build Addition to Basket</h3>
            <p className="text-xs text-[#373B3E] leading-relaxed">
              Please confirm you want to add these {eligibleItemsForBasket.length} eligible in-stock
              item(s) to your Peak Bikes basket. We check prices and stock again at checkout; final payment
              is completed at checkout.
            </p>
            <ul className="space-y-1.5 text-xs text-[#17191B] max-h-48 overflow-y-auto border-y border-[#E5E5E2] py-2.5">
              {eligibleItemsForBasket.map((item) => (
                <li key={item.product.slug} className="flex justify-between gap-2">
                  <span className="truncate">
                    {item.product.name} ({item.size})
                  </span>
                  <span className="font-semibold shrink-0">£{item.product.price.toLocaleString()}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-3.5 py-2 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] text-xs font-medium text-[#373B3E] hover:text-[#17191B]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAddToBasket}
                className="px-4 py-2 rounded-[4px] bg-[#739376] text-[#0A1020] font-semibold text-xs uppercase tracking-wider hover:bg-[#87A88A]"
              >
                Confirm &amp; Add to Basket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
