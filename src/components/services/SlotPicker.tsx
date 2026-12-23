'use client'

import React, { useMemo, useState } from 'react'
import { formatSlotDay, formatSlotTime, londonDate } from '@/lib/services/shared'

/** Days across the top, times below. Shows only times that are really free. */
export function SlotPicker({ slots, value, onChange }: { slots: string[]; value: string | null; onChange: (iso: string) => void }) {
  const days = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const slot of slots) {
      const day = londonDate(new Date(slot))
      map.set(day, [...(map.get(day) ?? []), slot])
    }
    return [...map]
  }, [slots])
  const [picked, setPicked] = useState<string | null>(null)
  const active = days.find(([day]) => day === (picked ?? (value ? londonDate(new Date(value)) : null))) ?? days[0]
  if (!active) return null

  return (
    <div className="space-y-4">
      <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2" role="group" aria-label="Choose a day" tabIndex={0}>
        {days.map(([day, times]) => (
          <button key={day} type="button" aria-pressed={day === active[0]} onClick={() => setPicked(day)}
            className={`min-h-[64px] min-w-[104px] shrink-0 snap-start rounded border px-3 py-2 text-left ${day === active[0] ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink'}`}>
            <span className="block text-sm font-medium">{formatSlotDay(day, true)}</span>
            <span className={`block text-sm ${day === active[0] ? 'text-on-dark-soft' : 'text-muted'}`}>{times.length} free</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="group" aria-label={`Times on ${formatSlotDay(active[0])}`}>
        {active[1].map((slot) => (
          <button key={slot} type="button" aria-pressed={value === slot} onClick={() => onChange(slot)}
            className={`min-h-[48px] rounded border text-base ${value === slot ? 'border-brand bg-brand font-medium text-white' : 'border-line-strong bg-surface text-ink hover:border-ink'}`}>
            {formatSlotTime(slot)}
          </button>
        ))}
      </div>
    </div>
  )
}
