"use client"

import React, { useEffect, useState } from 'react'
import { Link } from '@/lib/next-link'
import { PageHero } from '../components/layout/PageHero'
import ProductCard from '../components/ui/ProductCard.jsx'
import { useCart } from '../context/CartContext.jsx'

export default function WishlistPage() {
  const { wishlist, toggleWishlist } = useCart()
  const [products, setProducts] = useState(null)
  const [failed, setFailed] = useState(false)
  const ids = wishlist.join(',')
  useEffect(() => {
    if (!ids) return
    let live = true
    fetch(`/api/catalogue?ids=${ids}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('unavailable'))))
      .then((data) => { if (live) { setProducts(data.products); setFailed(false) } })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [ids])
  const saved = wishlist.map((id) => products?.find((p) => p.id === id)).filter(Boolean)
  const missing = products && !failed ? wishlist.filter((id) => !products.some((p) => p.id === id)) : []

  return (
    <div className="min-h-[70vh] bg-page">
      <PageHero title="Your wishlist" intro="Saved on this device only." crumbs={[{ label: 'Home', href: '/' }, { label: 'Wishlist' }]} />
      <div className="wrap py-10 lg:py-14">
        {missing.length > 0 && (
          <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded border border-line bg-surface p-4 text-base">
            <p>
              {missing.length === 1 ? '1 item you saved is' : `${missing.length} items you saved are`} no longer in the shop.
            </p>
            <button type="button" onClick={() => missing.forEach((id) => toggleWishlist(id))} className="btn btn-secondary">
              Remove {missing.length === 1 ? 'it' : 'them'}
            </button>
          </div>
        )}
        {failed ? (
          <p role="alert" className="text-base text-body">We cannot show your saved items at the moment. Please try again shortly.</p>
        ) : wishlist.length > 0 && !products ? (
          <p role="status" className="text-base text-body">Loading your saved items…</p>
        ) : saved.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
            {saved.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        ) : (
          <div className="rounded border border-line bg-surface p-6 sm:p-10">
            <h2 className="text-2xl font-medium">Nothing saved yet</h2>
            <p className="mt-2 text-base text-body">Press the heart on any product to keep it here.</p>
            <Link to="/bikes" className="btn btn-primary mt-6">Shop bikes and parts</Link>
          </div>
        )}
      </div>
    </div>
  )
}
