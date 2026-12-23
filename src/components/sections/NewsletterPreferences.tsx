'use client'

import { useState } from 'react'

export function NewsletterPreferences({ token }: { token: string }) {
  const [message, setMessage] = useState(token ? '' : 'This link is not complete. Please use the button in the email.')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(!token)

  const send = async (action: 'confirm' | 'unsubscribe') => {
    setBusy(true)
    try {
      const res = await fetch('/api/newsletter', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action }),
      })
      const data = await res.json()
      setDone(Boolean(data.ok))
      setMessage(
        data.ok
          ? action === 'confirm'
            ? 'Thank you. You are on the list.'
            : 'You have been removed from the list.'
          : data.error
      )
    } catch {
      setMessage('Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-xl px-6 pb-24 pt-[calc(var(--pb-nav-height,112px)+64px)]">
      <h1 className="mb-4 text-3xl font-light">Peak Bikes newsletter</h1>
      <p role="status" className="mb-6 text-base leading-relaxed">
        {message || 'Confirm that you want Peak Bikes news by email.'}
      </p>
      {!done && (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => send('confirm')}
            className="min-h-12 rounded-[4px] bg-[#17191B] px-6 text-sm font-medium text-white disabled:opacity-60"
          >
            Yes, add me
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => send('unsubscribe')}
            className="min-h-12 rounded-[4px] border border-[#17191B] px-6 text-sm font-medium disabled:opacity-60"
          >
            Remove me
          </button>
        </div>
      )}
    </section>
  )
}
