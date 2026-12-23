"use client"

import React from 'react'
import { Link } from '@/lib/next-link'
import { PageHero } from '../components/layout/PageHero'
import ProductCard from '../components/ui/ProductCard.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'

export default function WishlistPage() {
  const { wishlist, toggleWishlist } = useCart()
  const { products } = useStorefrontCatalogue()
  const saved = wishlist.map((id) => products.find((p) => p.id === id)).filter(Boolean)
  const missing = wishlist.filter((id) => !products.some((p) => p.id === id))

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
        {saved.length > 0 ? (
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
