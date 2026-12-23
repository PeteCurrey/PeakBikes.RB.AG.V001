"use client"

import React, { useState } from 'react'
import { Link } from "@/lib/next-link"
import { motion } from 'framer-motion'
import { Heart, ShoppingCart, Eye } from 'lucide-react'
import Badge from './Badge.jsx'
import { useCart } from '../../context/CartContext.jsx'

export default function ProductCard({ product, className = '', theme = 'light' }) {
  const isLight = theme === 'light'
  const { addToCart, openQuickView, toggleWishlist, isWishlisted } = useCart()
  const [addedAnim, setAddedAnim] = useState(false)

  const hasSale = product.rrp && product.rrp > product.price
  const saveAmount = hasSale ? product.rrp - product.price : null
  const wish = isWishlisted(product.id)
  const needsChoice = (product.variants?.length ?? 0) > 1

  const handleAddToCart = (e) => {
    e.preventDefault()
    if (needsChoice) {
      openQuickView(product)
      return
    }
    if (!addToCart(product, 1)) return
    setAddedAnim(true)
    setTimeout(() => setAddedAnim(false), 1200)
  }

  const handleWishlist = (e) => {
    e.preventDefault()
    toggleWishlist(product.id)
  }

  const handleQuickView = (e) => {
    e.preventDefault()
    openQuickView(product)
  }

  const badgeVariant =
    product.badge === 'Sale' ? 'sale' :
    product.badge === 'New' ? 'new' :
    product.badge === 'Limited' ? 'limited' :
    product.badge === 'Hot' ? 'hot' : null

  return (
    <motion.div
      className={`group relative flex flex-col rounded-[4px] overflow-hidden scroll-snap-item border transition-all duration-300 ${
        isLight
          ? 'bg-white border-[#E5E5E2] hover:border-[#17191B]/30 hover:shadow-[0_10px_28px_rgba(23,25,27,0.06)]'
          : 'bg-pb-black-card border-pb-border pb-card-hover'
      } ${className}`}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, ease: [0.25, 1, 0.5, 1] }}
    >
      {/* Image */}
      <Link
        to={`/products/${product.slug}`}
        className={`relative block overflow-hidden aspect-[4/3] pb-img-zoom ${
          isLight ? 'bg-[#F7F7F5]' : 'bg-pb-black-mid'
        }`}
      >
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {!isLight && (
          <div className="absolute inset-0 bg-gradient-to-t from-pb-black/40 to-transparent pointer-events-none" />
        )}

        {/* Badge */}
        {badgeVariant && (
          <div className="absolute top-3 left-3">
            <Badge variant={badgeVariant}>{product.badge}</Badge>
          </div>
        )}

        {/* Wishlist */}
        <button
          onClick={handleWishlist}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
            isLight
              ? 'bg-white/90 border-[#E5E5E2] hover:border-[#4A6B4E]'
              : 'bg-pb-black/60 backdrop-blur-sm border-white/10 hover:bg-pb-orange/20 hover:border-pb-orange/40'
          }`}
          aria-label={wish ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            size={14}
            className={wish ? 'fill-[#739376] text-[#739376]' : isLight ? 'text-[#373B3E]' : 'text-av-ivory'}
          />
        </button>

        {/* Quick view on hover */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] px-3 pb-3">
          <button
            onClick={handleQuickView}
            className={`flex items-center justify-center gap-2 w-full py-2 text-xs font-medium tracking-wider uppercase rounded-[3px] transition-colors duration-150 ${
              isLight
                ? 'bg-[#17191B]/90 text-white hover:bg-[#17191B]'
                : 'bg-pb-black/80 backdrop-blur-sm border border-white/10 text-av-ivory hover:bg-pb-orange/20'
            }`}
          >
            <Eye size={13} />
            Quick View
          </button>
        </div>
      </Link>

      {/* Info */}
      <div className="flex flex-col flex-1 p-4">
        <div className="flex items-center justify-between gap-2 mb-1">
          <p className={`text-[11px] font-semibold tracking-wider uppercase ${isLight ? 'text-[#74787B]' : 'text-pb-muted'}`}>
            {product.brand}
          </p>
          <span
            className={`text-[11px] font-medium ${
              product.inStock === false
                ? 'text-red-700'
                : isLight
                  ? 'text-emerald-700'
                  : 'text-emerald-400'
            }`}
          >
            {product.inStock === false ? 'Out of Stock' : 'In Stock'}
          </span>
        </div>
        <Link
          to={`/products/${product.slug}`}
          className={`font-medium text-[0.95rem] leading-snug mb-3 transition-colors line-clamp-2 ${
            isLight ? 'text-[#17191B] hover:text-[#4A6B4E]' : 'text-av-ivory hover:text-pb-orange'
          }`}
        >
          {product.name}
        </Link>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-[#E5E5E2]/60">
          {/* Price */}
          <div className="flex items-baseline gap-2">
            <span className={`font-semibold text-lg tabular-nums ${isLight ? 'text-[#17191B]' : 'text-av-ivory'}`}>
              £{product.price.toLocaleString()}
            </span>
            {hasSale && (
              <span className={`text-sm line-through tabular-nums ${isLight ? 'text-[#74787B]' : 'price-was'}`}>
                £{product.rrp.toLocaleString()}
              </span>
            )}
          </div>

          {/* Add to cart */}
          <motion.button
            onClick={handleAddToCart}
            disabled={product.inStock === false}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium uppercase tracking-wide transition-colors duration-200 ${
              product.inStock === false
                ? isLight
                  ? 'bg-[#F7F7F5] border border-[#E5E5E2] text-[#74787B] cursor-not-allowed'
                  : 'bg-pb-black-mid border border-pb-border text-pb-muted cursor-not-allowed'
                : addedAnim
                  ? 'bg-emerald-700 text-white'
                  : isLight
                    ? 'bg-[#17191B] text-white hover:bg-[#739376] hover:text-[#0A1020]'
                    : 'bg-pb-orange text-av-ivory hover:bg-pb-orange-dark'
            }`}
            whileTap={product.inStock === false ? undefined : { scale: 0.96 }}
            aria-label={product.inStock === false ? 'Out of stock' : needsChoice ? `Choose options for ${product.name}` : `Add ${product.name} to basket`}
          >
            <ShoppingCart size={13} />
            {product.inStock === false ? 'Unavailable' : addedAnim ? 'Added' : needsChoice ? 'Choose' : 'Add'}
          </motion.button>
        </div>

        {/* Save indicator */}
        {hasSale && (
          <p className={`text-xs font-light uppercase tracking-wide mt-2 ${isLight ? 'text-av-accent' : 'text-pb-sale'}`}>
            Save £{saveAmount}
          </p>
        )}
      </div>
    </motion.div>
  )
}
