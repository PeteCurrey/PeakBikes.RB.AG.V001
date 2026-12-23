"use client"

import React, { useEffect } from 'react'

/** Shown when a page fails. Plain links, because the fault may be in the page's own scripts. */
export function SiteError({ error, retry, area }: { error: unknown; retry: () => void; area: 'shop' | 'checkout' | 'account' | 'admin' | 'site' }) {
  useEffect(() => {
    const fault = error as { message?: string; digest?: string } | undefined
    // The server already reported its own faults, which carry a digest
    if (fault?.digest) return
    fetch('/api/errors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: String(fault?.message ?? error).slice(0, 1000), area }) }).catch(() => {})
  }, [error, area])

  return (
    <div className="wrap min-h-[60vh] pb-16 pt-[calc(var(--nav-height)+4rem)]" role="alert">
      <h1 className="title-section">Something went wrong</h1>
      <p className="mt-3 max-w-xl text-lg text-body">
        {area === 'checkout'
          ? 'This page did not load. If you have already paid, do not pay again: check your email for a confirmation first.'
          : 'This page did not load. Please try again. Your basket is safe.'}
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">Try again</button>
        <a href={area === 'admin' ? '/admin' : '/'} className="btn btn-secondary">{area === 'admin' ? 'Admin home' : 'Home page'}</a>
      </div>
    </div>
  )
}
