"use client"

import React, { useState } from 'react'
import { Link } from "@/lib/next-link"
import { motion } from 'framer-motion'
import { Heart, ShoppingCart, Eye } from 'lucide-react'
import Badge from './Badge.jsx'
import { useCart } from '../../context/CartContext.jsx'

export default function ProductCard({ product, className = '', theme = 'dark' }) {
  const isLight = theme === 'light'
  const { addToCart, openQuickView, toggleWishlist, isWishlisted } = useCart()
  const [addedAnim, setAddedAnim] = useState(false)

  const hasSale = product.rrp && product.rrp > product.price
  const saveAmount = hasSale ? product.rrp - product.price : null
  const wish = isWishlisted(product.id)

  const handleAddToCart = (e) => {
    e.preventDefault()
    addToCart(product, 1)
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
      className={`group relative flex flex-col rounded-sm overflow-hidden scroll-snap-item border transition-all duration-300 ${
        isLight
          ? 'bg-white border-[#0A1020]/10 hover:border-av-accent/40 hover:shadow-[0_12px_32px_rgba(10,16,32,0.08)]'
          : 'bg-pb-black-card border-pb-border pb-card-hover'
      } ${className}`}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, ease: [0.25, 1, 0.5, 1] }}
    >
      {/* Image */}
      <Link
        to={`/products/${product.slug}`}
        className={`relative block overflow-hidden aspect-[4/3] pb-img-zoom ${
          isLight ? 'bg-[#E9EDF5]' : 'bg-pb-black-mid'
        }`}
      >
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {/* Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-pb-black/40 to-transparent pointer-events-none" />

        {/* Badge */}
        {badgeVariant && (
          <div className="absolute top-3 left-3">
            <Badge variant={badgeVariant}>{product.badge}</Badge>
          </div>
        )}

        {/* Wishlist */}
        <button
          onClick={handleWishlist}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-pb-black/60 backdrop-blur-sm border border-white/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-pb-orange/20 hover:border-pb-orange/40"
          aria-label={wish ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            size={14}
            className={wish ? 'fill-pb-orange text-pb-orange' : 'text-av-ivory'}
          />
        </button>

        {/* Quick view on hover */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] px-3 pb-3">
          <button
            onClick={handleQuickView}
            className="flex items-center justify-center gap-2 w-full py-2 bg-pb-black/80 backdrop-blur-sm border border-white/10 text-av-ivory text-xs font-display font-700 tracking-widest uppercase rounded-sm hover:bg-pb-orange/20 hover:border-pb-orange/30 transition-colors duration-150"
          >
            <Eye size={13} />
            Quick View
          </button>
        </div>
      </Link>

      {/* Info */}
      <div className="flex flex-col flex-1 p-4">
        <p className={`text-xs font-light tracking-widest uppercase mb-1 ${isLight ? 'text-[#52607A]' : 'text-pb-muted'}`}>
          {product.brand}
        </p>
        <Link
          to={`/products/${product.slug}`}
          className={`font-body font-light text-[0.9rem] leading-snug mb-3 transition-colors line-clamp-2 ${
            isLight ? 'text-[#0A1020] hover:text-av-accent' : 'text-av-ivory hover:text-pb-orange'
          }`}
        >
          {product.name}
        </Link>

        <div className="mt-auto flex items-center justify-between gap-2">
          {/* Price */}
          <div className="flex items-baseline gap-2">
            <span className={`font-light text-lg tabular-nums ${isLight ? 'text-[#0A1020]' : 'text-av-ivory'}`}>
              £{product.price.toLocaleString()}
            </span>
            {hasSale && (
              <span className={`text-sm line-through tabular-nums ${isLight ? 'text-[#7C869A]' : 'price-was'}`}>
                £{product.rrp.toLocaleString()}
              </span>
            )}
          </div>

          {/* Add to cart */}
          <motion.button
            onClick={handleAddToCart}
            disabled={product.inStock === false}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-sm text-xs font-light uppercase tracking-wide transition-all duration-200 ${
              product.inStock === false
                ? 'bg-pb-black-mid border border-pb-border text-pb-muted cursor-not-allowed'
                : addedAnim
                  ? 'bg-pb-success text-[#060A14]'
                  : isLight
                    ? 'bg-[#0A1020] text-[#F2EEE6] hover:bg-av-accent'
                    : 'bg-pb-orange text-av-ivory hover:bg-pb-orange-dark'
            }`}
            whileTap={product.inStock === false ? undefined : { scale: 0.95 }}
            aria-label={product.inStock === false ? 'Out of stock' : 'Add to basket'}
          >
            <ShoppingCart size={13} />
            {product.inStock === false ? 'Out of Stock' : addedAnim ? 'Added!' : 'Add'}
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
