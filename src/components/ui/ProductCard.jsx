"use client"

import React, { useState } from 'react'
import { Heart } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { useCart } from '../../context/CartContext.jsx'
import { availability, TONES } from '../../lib/storefront/availability'
import Badge from './Badge.jsx'
import { Photo } from '@/components/ui/Photo'

const BADGES = { Sale: 'sale', New: 'new', Limited: 'limited', Hot: 'hot' }

export default function ProductCard({ product, className = '' }) {
  const { addToCart, openQuickView, toggleWishlist, isWishlisted } = useCart()
  const [added, setAdded] = useState(false)

  const saving = product.rrp && product.rrp > product.price ? Math.round((product.rrp - product.price) * 100) / 100 : 0
  const saved = isWishlisted(product.id)
  const needsChoice = (product.variants?.length ?? 0) > 1
  const soldOut = product.inStock === false
  const status = availability(product)

  const handleAdd = () => {
    if (needsChoice) return openQuickView(product)
    if (!addToCart(product, 1)) return
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <article className={`group relative flex flex-col overflow-hidden rounded border border-line bg-surface transition-colors hover:border-line-strong ${className}`}>
      <Link to={`/products/${product.slug}`} className="block aspect-[4/3] w-full overflow-hidden bg-sunken" tabIndex={-1} aria-hidden="true">
        {product.image && <Photo src={product.image} alt="" className="h-full w-full object-cover" sizes="(max-width: 1023px) 50vw, 25vw" />}
      </Link>

      {BADGES[product.badge] && (
        <div className="absolute left-3 top-3">
          <Badge variant={BADGES[product.badge]}>{product.badge}</Badge>
        </div>
      )}
      <button
        type="button"
        onClick={() => toggleWishlist(product.id)}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-surface/95 text-ink hover:text-brand"
      >
        <Heart size={18} className={saved ? 'fill-brand text-brand' : ''} />
      </button>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-sm text-muted">{product.brand}</p>
        <h3 className="mt-0.5 text-base font-medium leading-snug text-ink">
          <Link to={`/products/${product.slug}`} className="hover:text-brand">{product.name}</Link>
        </h3>
        <p className={`mt-1 text-sm ${TONES[status.tone]}`}>{status.label}</p>

        <div className="mt-auto pt-3">
          <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="text-lg font-semibold text-ink">{product.priceVaries && <span className="text-sm font-normal">From </span>}£{product.price.toLocaleString()}</span>
            {saving > 0 && (
              <>
                <span className="text-sm text-muted line-through">£{product.rrp.toLocaleString()}</span>
                <span className="text-sm font-medium text-brand">Save £{saving.toLocaleString()}</span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut}
            aria-label={added ? undefined : soldOut ? `Unavailable: ${product.name}` : needsChoice ? `Choose options: ${product.name}` : `Add to basket: ${product.name}`}
            className="btn btn-secondary mt-3 w-full px-2"
          >
            {soldOut ? 'Unavailable' : added ? 'Added to basket' : needsChoice ? 'Choose options' : 'Add to basket'}
          </button>
        </div>
      </div>
    </article>
  )
}
