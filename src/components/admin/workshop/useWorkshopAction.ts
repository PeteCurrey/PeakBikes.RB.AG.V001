'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

/** Sends one staff action, then reloads the page data so the screen shows what was really saved. */
export function useWorkshopAction(endpoint = '/api/admin/workshop') {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const run = async (body: object, done = 'Saved.') => {
    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      setNotice(res.ok ? { ok: true, text: done } : { ok: false, text: data.error ?? 'That did not save. Please try again.' })
      if (res.ok) router.refresh()
      return res.ok
    } catch {
      setNotice({ ok: false, text: 'That did not save. Check your connection and try again.' })
      return false
    } finally {
      setBusy(false)
    }
  }
  return { run, busy, notice }
}
