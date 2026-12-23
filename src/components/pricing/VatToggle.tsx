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
      className="inline-flex items-center rounded-sm border border-line bg-surface p-0.5 text-sm"
      role="group"
      aria-label="VAT display mode"
    >
      <button
        type="button"
        onClick={() => onChange('inc_vat')}
        className={`px-2.5 py-1 rounded-sm transition-colors ${
          mode === 'inc_vat' ? 'bg-brand text-white font-semibold' : 'text-body hover:text-ink'
        }`}
      >
        Inc. VAT
      </button>
      <button
        type="button"
        onClick={() => onChange('exc_vat')}
        className={`px-2.5 py-1 rounded-sm transition-colors ${
          mode === 'exc_vat' ? 'bg-brand text-white font-semibold' : 'text-body hover:text-ink'
        }`}
      >
        Ex. VAT
      </button>
    </div>
  )
}
