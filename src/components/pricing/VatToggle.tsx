'use client'

import React from 'react'

export function VatToggle({
  mode,
  onChange,
  canToggle,
}: {
  mode: 'inc_vat' | 'exc_vat'
  onChange: (next: 'inc_vat' | 'exc_vat') => void
  canToggle: boolean
}) {
  if (!canToggle) return null

  return (
    <div
      className="inline-flex items-center rounded-sm border border-pb-border bg-av-obsidian p-0.5 text-[11px] uppercase tracking-[0.12em]"
      role="group"
      aria-label="VAT display mode"
    >
      <button
        type="button"
        onClick={() => onChange('inc_vat')}
        className={`px-2.5 py-1 rounded-sm transition-colors ${
          mode === 'inc_vat' ? 'bg-av-accent text-av-ink font-semibold' : 'text-av-mist hover:text-av-ivory'
        }`}
      >
        Inc. VAT
      </button>
      <button
        type="button"
        onClick={() => onChange('exc_vat')}
        className={`px-2.5 py-1 rounded-sm transition-colors ${
          mode === 'exc_vat' ? 'bg-av-accent text-av-ink font-semibold' : 'text-av-mist hover:text-av-ivory'
        }`}
      >
        Ex. VAT
      </button>
    </div>
  )
}
