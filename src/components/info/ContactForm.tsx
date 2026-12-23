'use client'

import React, { useState } from 'react'
import { Link } from '@/lib/next-link'

const TOPICS = [
  { value: 'general', label: 'A general question' },
  { value: 'order', label: 'An order, delivery or return' },
  { value: 'workshop', label: 'The workshop or a booking' },
  { value: 'bike_sizing', label: 'Bike sizing' },
] as const

const FIELD =
  'w-full rounded-[4px] border border-[#74787B] bg-white px-3.5 py-3 text-base text-[#17191B] focus:outline-none focus:ring-2 focus:ring-[#4A6B4E]'

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const topic = TOPICS.find((t) => t.value === form.get('topic')) ?? TOPICS[0]
    const orderNumber = String(form.get('orderNumber') ?? '').trim()

    setStatus('sending')
    setError('')
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          subject: orderNumber ? `${topic.label} (${orderNumber})` : topic.label,
          message: form.get('message'),
          website_hp: form.get('website_hp'),
          enquiryType: topic.value,
          source: 'contact_page',
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) throw new Error(data?.error)
      setStatus('sent')
    } catch (err) {
      setStatus('idle')
      setError(
        (err instanceof Error && err.message) || 'We could not send your message. Please try again in a few minutes.'
      )
    }
  }

  if (status === 'sent') {
    return (
      <div role="status" className="rounded-[4px] border border-[#4A6B4E]/40 bg-[#D9E2D4]/45 p-6">
        <h2 className="text-xl font-medium">Message sent</h2>
        <p className="mt-2 text-base text-[#373B3E]">Thank you. We will reply to the email address you gave us.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Your name</span>
          <input name="name" required maxLength={120} autoComplete="name" className={FIELD} />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Email address</span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={FIELD} />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          <span>What is it about?</span>
          <select name="topic" className={FIELD}>
            {TOPICS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Order or booking number (optional)</span>
          <input name="orderNumber" maxLength={60} className={FIELD} />
        </label>
      </div>

      <label className="block space-y-1.5 text-sm font-medium">
        <span>Your message</span>
        <textarea name="message" required rows={6} maxLength={4000} className={FIELD} />
      </label>

      {error && (
        <p role="alert" className="rounded-[4px] border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="min-h-[48px] rounded-[4px] bg-[#17191B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4A6B4E] disabled:opacity-60"
      >
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      <p className="text-sm text-[#5C6063]">
        We use your details only to answer you. See our{' '}
        <Link to="/legal/privacy" className="underline underline-offset-2 hover:text-[#4A6B4E]">
          privacy notice
        </Link>
        .
      </p>
    </form>
  )
}
