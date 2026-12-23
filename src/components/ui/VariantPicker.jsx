"use client"

import { chooseOption, getOptionGroups, isOptionAvailable } from '@/lib/storefront/variant-options'

export default function VariantPicker({ product, selection, onChange, theme = 'light' }) {
  const groups = getOptionGroups(product)
  if (groups.length === 0) return null
  const light = theme === 'light'

  return (
    <div className="space-y-4">
      {groups.map((group, index) => (
        <fieldset key={group.key}>
          <legend className={`mb-2 text-sm font-medium ${light ? 'text-[#17191B]' : 'text-av-ivory'}`}>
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
                  className={`min-h-11 min-w-11 rounded-[4px] border px-4 text-sm font-medium transition-colors ${
                    selected
                      ? light
                        ? 'border-[#17191B] bg-[#17191B] text-white'
                        : 'border-av-ivory bg-av-ivory text-[#17191B]'
                      : light
                        ? 'border-[#C9C9C4] bg-white text-[#17191B] hover:border-[#17191B]'
                        : 'border-pb-border bg-pb-black text-av-ivory hover:border-av-ivory'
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
