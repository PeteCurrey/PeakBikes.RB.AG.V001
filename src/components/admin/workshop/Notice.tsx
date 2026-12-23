import React from 'react'

export function Notice({ notice }: { notice: { ok: boolean; text: string } | null }) {
  if (!notice) return null
  return <p role={notice.ok ? 'status' : 'alert'} className={`rounded border p-3 text-sm ${notice.ok ? 'border-brand bg-sage text-ink' : 'border-red-700 bg-white text-red-700'}`}>{notice.text}</p>
}
