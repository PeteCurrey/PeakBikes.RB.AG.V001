"use client"

import React, { useState } from 'react'
import { Heart, X } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { useCart } from '../../context/CartContext.jsx'
import { findSelectedVariant } from '../../lib/storefront/variant-options'
import { Modal } from './Modal'
import { availability, supplyForQuantity, TONES } from '../../lib/storefront/availability'
import VariantPicker from './VariantPicker.jsx'
import { Photo } from '@/components/ui/Photo'

export default function QuickViewModal() {
  const { quickViewProduct } = useCart()
  // Keyed so that a choice made for one product never carries over to the next
  return quickViewProduct ? <QuickView key={quickViewProduct.id} p={quickViewProduct} /> : null
}

function QuickView({ p }) {
  const { closeQuickView, addToCart, isWishlisted, toggleWishlist } = useCart()
  const [selection, setSelection] = useState({})

  const variant = findSelectedVariant(p, selection)
  const price = variant?.price ?? p.price
  const rrp = variant ? variant.compareAt : p.rrp
  const saving = rrp && rrp > price ? Math.round((rrp - price) * 100) / 100 : 0
  const soldOut = p.inStock === false || (variant && !(variant.stockCount > 0))
  const saved = isWishlisted(p.id)
  const status = availability(variant ? supplyForQuantity(variant, 1) : p)

  const handleAdd = () => {
    if (!variant || !addToCart(p, 1, null, variant)) return
    closeQuickView()
  }

  return (
    <Modal label={p.name} onClose={closeQuickView} className="max-w-3xl">
      <button
        type="button"
        onClick={closeQuickView}
        aria-label="Close"
        className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink hover:bg-sunken"
      >
        <X size={20} />
      </button>
      <div className="grid md:grid-cols-2">
        <div className="aspect-[4/3] bg-sunken md:aspect-auto">
          {p.image && <Photo src={p.image} alt={p.name} className="h-full w-full object-cover" sizes="(max-width: 1023px) 100vw, 50vw" />}
        </div>
        <div className="flex flex-col gap-5 p-5 sm:p-7">
          <div className="md:pr-10">
            <p className="text-sm text-muted">{p.brand}</p>
            <h2 className="mt-1 text-2xl font-medium leading-tight">{p.name}</h2>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-3 tabular-nums">
              <span className="text-2xl font-semibold">{!variant && p.priceVaries && <span className="text-base font-normal">From </span>}£{price.toLocaleString()}</span>
              {saving > 0 && (
                <>
                  <span className="text-base text-muted line-through">£{rrp.toLocaleString()}</span>
                  <span className="text-base font-medium text-brand">Save £{saving.toLocaleString()}</span>
                </>
              )}
            </p>
            <p className={`mt-2 text-sm font-medium ${TONES[status.tone]}`}>{status.label}</p>
          </div>
          {p.description && <p className="line-clamp-3 text-base text-body">{p.description}</p>}
          <VariantPicker product={p} selection={selection} onChange={setSelection} />
          <div className="mt-auto flex gap-3">
            <button type="button" onClick={handleAdd} disabled={soldOut || !variant} className="btn btn-primary min-h-[48px] flex-1">
              {soldOut ? 'Unavailable' : variant ? 'Add to basket' : 'Choose an option'}
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(p.id)}
              aria-pressed={saved}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              className="btn btn-secondary min-h-[48px] w-12 px-0"
            >
              <Heart size={18} className={saved ? 'fill-brand text-brand' : ''} />
            </button>
          </div>
          <Link to={`/products/${p.slug}`} onClick={closeQuickView} className="text-center text-sm font-semibold text-brand underline-offset-4 hover:underline">
            See full details
          </Link>
        </div>
      </div>
    </Modal>
  )
}
