'use client'

import React, { useState } from 'react'

const field = 'mt-1 w-full rounded border border-line-strong bg-surface px-3 py-2 text-base text-ink'

export function WriteReview({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({})

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setState({ busy: true })
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          rating: Number(form.get('rating')),
          title: form.get('title') || undefined,
          body: form.get('body'),
          authorName: form.get('authorName'),
        }),
      })
      const data = await res.json()
      setState(data.ok ? { done: true } : { error: data.error })
    } catch {
      setState({ error: 'We could not send that. Please try again.' })
    }
  }

  if (state.done) return <p role="status" className="text-base text-brand">Thank you. Your review will appear once we’ve checked it.</p>
  if (!open) return <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>Write a review</button>

  return (
    <form onSubmit={send} className="max-w-xl space-y-4">
      <p className="text-base text-body">For customers who bought this. Sign in to the account you ordered with.</p>
      <label className="block text-base font-medium">Rating
        <select name="rating" required defaultValue="" className={field}>
          <option value="" disabled>Choose</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} out of 5</option>)}
        </select>
      </label>
      <label className="block text-base font-medium">Headline (optional)<input name="title" maxLength={100} className={field} /></label>
      <label className="block text-base font-medium">Your review<textarea name="body" required minLength={10} maxLength={2000} rows={4} className={field} /></label>
      <label className="block text-base font-medium">Name to show<input name="authorName" required maxLength={60} autoComplete="given-name" className={field} /></label>
      {state.error && <p role="alert" className="text-base text-red-700">{state.error}</p>}
      <button type="submit" disabled={state.busy} className="btn btn-primary">{state.busy ? 'Sending…' : 'Send review'}</button>
    </form>
  )
}
