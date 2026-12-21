'use client'

import React, { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, ArrowRight, FileText, Bike, UserPlus } from 'lucide-react'
import { ADMIN_NAVIGATION } from '@/lib/admin/navigation'
import { hasPermission, type PermissionKey } from '@/lib/admin/permissions'

interface SearchResultItem {
  id: string
  category: 'product' | 'order' | 'customer' | 'lead' | 'supplier' | 'page'
  title: string
  subtitle: string
  href: string
}

export function GlobalSearchModal({
  open,
  onClose,
  permissions,
  isConfigured,
}: {
  open: boolean
  onClose: () => void
  permissions: PermissionKey[]
  isConfigured: boolean
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResultItem[]>([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (open) {
      setQuery('')
      setResults([])
      setActiveIndex(0)
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      return
    }

    if (!isConfigured) {
      const lowerQ = q.toLowerCase()
      const navMatches: SearchResultItem[] = []
      for (const group of ADMIN_NAVIGATION) {
        for (const item of group.items) {
          if (!hasPermission(permissions, item.permission)) continue
          if (
            item.label.toLowerCase().includes(lowerQ) ||
            group.section.toLowerCase().includes(lowerQ)
          ) {
            navMatches.push({
              id: `nav:${item.href}`,
              category: 'page',
              title: item.label,
              subtitle: `${group.section} · ${item.href}`,
              href: item.href,
            })
          }
        }
      }
      setResults(navMatches.slice(0, 15))
      setActiveIndex(0)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    fetch(`/api/admin/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok) {
          setResults(data.results ?? [])
          setActiveIndex(0)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))

    return () => controller.abort()
  }, [query, open, isConfigured, permissions])

  if (!open) return null

  const handleSelect = (item: SearchResultItem) => {
    onClose()
    router.push(item.href)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault()
      handleSelect(results[activeIndex])
    }
  }

  const getCategoryIcon = (cat: SearchResultItem['category']) => {
    if (cat === 'product') return <Bike size={15} className="text-av-accent" />
    if (cat === 'lead') return <UserPlus size={15} className="text-pb-success" />
    return <FileText size={15} className="text-av-mist" />
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-av-abyss/80 backdrop-blur-sm pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-av-panel border border-pb-border rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-pb-border">
          <Search size={18} className="text-av-mist shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, SKUs, orders, customers, leads, suppliers, pages..."
            className="w-full bg-transparent text-sm text-av-ivory placeholder:text-av-graphite focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 text-av-mist hover:text-av-ivory rounded"
            aria-label="Close global search"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-pb-border/60">
          {query.trim().length < 2 ? (
            <div className="px-4 py-6 text-xs text-av-graphite">
              Type at least 2 characters to search across permitted admin modules and records.
            </div>
          ) : loading ? (
            <div className="px-4 py-6 text-xs text-av-mist">Searching...</div>
          ) : results.length === 0 ? (
            <div className="px-4 py-6 text-xs text-av-graphite">
              No matching records found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => handleSelect(item)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-left transition-colors ${
                  idx === activeIndex ? 'bg-av-raised' : 'hover:bg-av-raised/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {getCategoryIcon(item.category)}
                  <div className="min-w-0">
                    <div className="text-sm text-av-ivory truncate">{item.title}</div>
                    <div className="text-xs text-av-graphite truncate">{item.subtitle}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-av-canvas border border-pb-border text-av-mist">
                    {item.category}
                  </span>
                  <ArrowRight size={14} className="text-av-graphite" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
