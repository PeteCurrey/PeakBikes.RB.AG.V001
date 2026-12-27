"use client"

import { track } from '@/lib/analytics'
import React, { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { useCart } from '../../context/CartContext.jsx'
import { availability, TONES } from '../../lib/storefront/availability'
import { Modal } from '../ui/Modal'
import { Photo } from '@/components/ui/Photo'

const SHORTCUTS = [
  { label: 'Full suspension', url: '/bikes/full-suspension' },
  { label: 'Hardtails', url: '/bikes/hardtail' },
  { label: 'Electric', url: '/bikes/electric' },
  { label: 'Forks', url: '/components/forks' },
  { label: 'Helmets', url: '/helmets' },
  { label: 'Repairs', url: '/services/repairs' },
]

export default function SearchModal() {
  const { isSearchOpen, searchQuery } = useCart()
  // Mounted only while open, so every search starts from what was typed in the header
  return isSearchOpen ? <SearchPanel initialQuery={searchQuery} /> : null
}

function SearchPanel({ initialQuery }) {
  const { closeSearch } = useCart()
  const [query, setQuery] = useState(initialQuery || '')
  const [found, setFound] = useState(null)

  const term = query.trim()
  useEffect(() => {
    if (!term) return
    const stop = new AbortController()
    const timer = setTimeout(() => {
      fetch(`/api/catalogue?q=${encodeURIComponent(term)}`, { signal: stop.signal })
        .then(async (res) => ({ term, ...(await res.json()) }))
        .then((result) => { setFound(result); track('search', { search_term: term.slice(0, 80) }) })
        .catch((error) => { if (error?.name !== 'AbortError') setFound({ term, ok: false }) })
    }, 200)
    return () => { clearTimeout(timer); stop.abort() }
  }, [term])
  const current = found?.term === term ? found : null
  const matches = current?.products ?? []

  return (
    <Modal label="Search" onClose={closeSearch} placement="full">
      <div className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="wrap flex items-center gap-3 py-4">
          <Search size={22} className="shrink-0 text-muted" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search the shop"
            placeholder="Search bikes, apparel, components, brands..."
            className="h-12 min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-muted sm:text-xl [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="min-h-[44px] px-2 text-sm font-semibold text-body hover:text-ink">
              Clear
            </button>
          )}
          <button type="button" onClick={closeSearch} aria-label="Close search" className="flex h-11 w-11 items-center justify-center rounded hover:bg-sunken">
            <X size={22} />
          </button>
        </div>
      </div>

      <div className="wrap space-y-10 py-8">
        {term && (
          <section aria-label="Results">
            <h2 className="mb-4 text-base font-semibold" aria-live="polite">
              {!current ? 'Searching…' : current.ok ? `${current.total} ${current.total === 1 ? 'product' : 'products'} for “${term}”` : 'Search is not available at the moment'}
            </h2>
            {!current ? null : !current.ok ? (
              <p className="text-base text-body">Please try again shortly.</p>
            ) : matches.length === 0 ? (
              <p className="text-base text-body">Check the spelling, or try a wider word such as “fork” or “helmet”.</p>
            ) : (
              <>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {matches.map((p) => (
                  <li key={p.id}>
                    <Link to={`/products/${p.slug}`} onClick={closeSearch} className="flex h-full gap-4 rounded border border-line p-3 hover:border-ink">
                      <span className="h-20 w-20 shrink-0 overflow-hidden rounded bg-sunken">
                        {p.image && <Photo src={p.image} alt="" className="h-full w-full object-cover" sizes="64px" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm text-muted">{p.brand}</span>
                        <span className="block text-base font-medium leading-snug">{p.name}</span>
                        <span className="mt-1 block text-base font-semibold tabular-nums">{p.priceVaries ? 'From ' : ''}£{p.price.toLocaleString()}</span>
                        <span className={`block text-sm ${TONES[availability(p).tone]}`}>{availability(p).label}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {current.total > matches.length && (
                <Link to={`/shop?q=${encodeURIComponent(term)}`} onClick={closeSearch} className="btn btn-secondary mt-5">See all {current.total} products</Link>
              )}
              </>
            )}
          </section>
        )}
        <nav aria-label="Popular pages">
          <h2 className="mb-3 text-base font-semibold">Popular pages</h2>
          <div className="flex flex-wrap gap-2">
            {SHORTCUTS.map((item) => (
              <Link key={item.url} to={item.url} onClick={closeSearch} className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong px-4 text-sm font-medium hover:border-ink">
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </Modal>
  )
}
