"use client"

import React from 'react'
import { Link } from '@/lib/next-link'
import { useCart } from '../context/CartContext.jsx'

export default function NotFoundPage() {
  const { openSearch } = useCart()

  return (
    <div className="min-h-[70vh] bg-page pt-[var(--nav-height)]">
      <div className="wrap py-16 lg:py-24">
        <h1 className="title-section">We cannot find that page</h1>
        <p className="mt-3 text-lg text-body">It may have moved, or the link may be wrong.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/shop" className="btn btn-primary">Shop bikes and parts</Link>
          <button type="button" onClick={() => openSearch()} className="btn btn-secondary">Search</button>
        </div>
      </div>
    </div>
  )
}
