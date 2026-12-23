"use client"

import { chooseOption, getOptionGroups, isOptionAvailable } from '@/lib/storefront/variant-options'

export default function VariantPicker({ product, selection, onChange }) {
  const groups = getOptionGroups(product)
  if (groups.length === 0) return null

  return (
    <div className="space-y-4">
      {groups.map((group, index) => (
        <fieldset key={group.key}>
          <legend className="mb-2 text-sm font-semibold text-ink">
            {group.label}
            {selection[group.key] ? `: ${selection[group.key]}` : ''}
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {group.values.map((value) => {
              const selected = selection[group.key] === value
              const available = isOptionAvailable(product, selection, index, value)
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  aria-label={available ? value : `${value}, sold out`}
                  disabled={!available}
                  onClick={() => onChange(chooseOption(product, selection, index, value))}
                  className={`min-h-11 min-w-11 rounded border px-4 text-sm font-medium transition-colors ${
                    selected ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:border-ink'
                  } disabled:cursor-not-allowed disabled:line-through disabled:opacity-45`}
                >
                  {value}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
    </div>
  )
}
