'use client'

import React, { useState } from 'react'

const FIELD = 'w-full rounded border border-muted bg-white px-3.5 py-3 text-base text-ink focus:outline-none focus:ring-2 focus:ring-brand'
const QUESTIONS = [
  ['make', 'Make and model', true], ['year', 'Year, if you know it', false], ['size', 'Frame size', false],
] as const

export function TradeInForm() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '').trim()
    setStatus('sending')
    setError('')
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: value('name'),
          email: value('email'),
          subject: `Trade-in: ${value('make')}`.slice(0, 120),
          message: [...QUESTIONS.map(([name, label]) => `${label}: ${value(name) || 'not given'}`), `Condition: ${value('condition')}`].join('\n'),
          website_hp: value('website_hp'),
          enquiryType: 'general',
          source: 'trade_in',
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) throw new Error(data?.error)
      setStatus('sent')
    } catch (err) {
      setStatus('idle')
      setError((err instanceof Error && err.message) || 'We could not send that. Please try again in a few minutes.')
    }
  }

  if (status === 'sent') return <p role="status" className="rounded border border-brand/40 bg-sage/45 p-6 text-base">Sent. We’ll reply to the email address you gave us.</p>

  return (
    <form onSubmit={send} className="space-y-5">
      <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {QUESTIONS.map(([name, label, required]) => (
        <label key={name} className="block space-y-1.5 text-sm font-medium"><span>{label}</span><input name={name} required={required} maxLength={120} className={FIELD} /></label>
      ))}
      <label className="block space-y-1.5 text-sm font-medium"><span>Condition, faults and recent work</span><textarea name="condition" required rows={4} maxLength={1500} className={FIELD} /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-medium"><span>Your name</span><input name="name" required maxLength={120} autoComplete="name" className={FIELD} /></label>
        <label className="block space-y-1.5 text-sm font-medium"><span>Email address</span><input name="email" type="email" required maxLength={200} autoComplete="email" className={FIELD} /></label>
      </div>
      {error && <p role="alert" className="text-base text-red-700">{error}</p>}
      <button type="submit" disabled={status === 'sending'} className="btn btn-primary">{status === 'sending' ? 'Sending…' : 'Send details'}</button>
    </form>
  )
}
