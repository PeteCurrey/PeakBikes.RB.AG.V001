'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SlidersHorizontal } from 'lucide-react'

/** Filters sit beside the list on a computer and behind a button on a phone. */
export function FilterPanel({ count, children }: { count: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="w-full shrink-0 lg:w-64">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="product-filters" className="btn btn-secondary w-full lg:hidden">
        <SlidersHorizontal size={16} aria-hidden="true" /> {open ? 'Hide filters' : 'Filters'}{count > 0 ? ` (${count})` : ''}
      </button>
      <div id="product-filters" className={`${open ? 'mt-3 block' : 'hidden'} space-y-6 rounded border border-line bg-surface p-5 lg:mt-0 lg:block`}>
        {children}
      </div>
    </div>
  )
}

export function SortSelect({ value, options }: { value: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter()
  return (
    <>
      <label htmlFor="product-sort" className="sr-only">Sort by</label>
      <select
        id="product-sort"
        value={value}
        onChange={(event) => router.push(options.find((option) => option.value === event.target.value)!.href, { scroll: false })}
        className="h-11 max-w-[12rem] rounded border border-line-strong bg-surface px-3 text-sm font-medium text-ink"
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </>
  )
}
