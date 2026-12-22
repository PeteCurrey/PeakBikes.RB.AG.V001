"use client"

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import { Link } from '@/lib/next-link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShoppingCart, Heart, Star, ShieldCheck, Truck, RotateCcw,
  Zap, Wrench, CheckCircle2, ChevronRight, Info, Clock, Ruler, ArrowRight
} from 'lucide-react'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { resolveProductVariant } from '../lib/storefront/cart-utils'
import ProductCard from '../components/ui/ProductCard.jsx'
import { getBrandDiscoveryLinksForProduct } from '../lib/brands/ecosystem'

const sizeGuideData = [
  { size: 'S', heightImperial: "5'2\" - 5'6\"", heightMetric: '157 - 168 cm', insideLeg: '27" - 30"' },
  { size: 'M', heightImperial: "5'6\" - 5'10\"", heightMetric: '168 - 178 cm', insideLeg: '30" - 32"' },
  { size: 'L', heightImperial: "5'10\" - 6'2\"", heightMetric: '178 - 188 cm', insideLeg: '32" - 34"' },
  { size: 'XL', heightImperial: "6'2\" - 6'6\"", heightMetric: '188 - 198 cm', insideLeg: '34" - 36"' },
]

export default function PdpPage() {
  const { products } = useStorefrontCatalogue()
  const { slug } = useParams()
  const { addToCart, toggleWishlist, isWishlisted } = useCart()

  // Strict slug lookup: never fall back to products[0]
  const product = products.find(p => p.slug === slug) || null
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [selectedSize, setSelectedSize] = useState('M')
  const [activeTab, setActiveTab] = useState('specs')
  const [showSizeModal, setShowSizeModal] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)

  if (!product) {
    return (
      <div className="pt-[var(--pb-nav-height,112px)] min-h-[70vh] bg-[#F7F7F5] text-[#17191B] flex flex-col items-center justify-center px-6 text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E]">
          Peak Bikes Catalogue
        </p>
        <h1 className="text-2xl sm:text-4xl font-light tracking-tight text-[#17191B]">
          Product Unavailable
        </h1>
        <p className="text-sm text-[#373B3E] max-w-md leading-relaxed">
          This product is not currently published in the live Peak Bikes catalogue.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/bikes/all"
            className="inline-flex items-center gap-2 rounded-[4px] bg-[#17191B] hover:bg-[#4A6B4E] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors"
          >
            Browse All Bikes
          </Link>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 rounded-[4px] border border-[#E5E5E2] bg-white hover:border-[#4A6B4E] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] transition-colors"
          >
            Workshop Services
          </Link>
        </div>
      </div>
    )
  }

  const wish = isWishlisted(product.id)
  const hasSale = product.rrp && product.rrp > product.price
  const saveAmount = hasSale ? product.rrp - product.price : null

  // Authoritative product gallery from Supabase (zero hardcoded stock URLs)
  const images =
    Array.isArray(product.gallery) && product.gallery.length > 0
      ? product.gallery
      : product.image
        ? [product.image]
        : []

  // Related products for "Frequently Bought Together"
  const relatedProducts = products.filter(p => p.id !== product.id).slice(0, 4)

  const handleAddToCart = () => {
    const resolved = resolveProductVariant(product, selectedSize)
    if (!product?.id || !resolved.variantId) return
    addToCart(product, quantity, selectedSize, { id: resolved.variantId, sku: resolved.sku, title: resolved.variantTitle, price: resolved.displayPrice })
    setAddedToCart(true)
    setTimeout(() => setAddedToCart(false), 2000)
  }

  // Monthly 0% finance calculation
  const monthlyFinance12 = Math.ceil(product.price / 12)
  const monthlyFinance24 = Math.ceil(product.price / 24)

  return (
    <div className="pt-[var(--pb-nav-height,112px)] min-h-screen bg-[#F7F7F5] text-[#17191B]">
      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-[#E5E5E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex items-center gap-2 text-xs text-[#74787B] overflow-x-auto whitespace-nowrap">
            <Link to="/" className="hover:text-[#4A6B4E] transition-colors">Home</Link>
            <ChevronRight size={12} />
            <Link to="/bikes" className="hover:text-[#4A6B4E] transition-colors">Mountain Bikes</Link>
            <ChevronRight size={12} />
            <span className="text-[#373B3E]">{product.category}</span>
            <ChevronRight size={12} />
            <span className="text-[#17191B] font-medium truncate">{product.name}</span>
          </nav>
        </div>
      </div>

      {/* Main Product Showcase Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

          {/* Left Column: Visual Gallery (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Primary Main Image Frame */}
            <div className="relative aspect-[4/3] rounded-[4px] bg-white border border-[#E5E5E2] overflow-hidden pb-img-zoom group">
              {images[selectedImage] ? (
                <img
                  src={images[selectedImage]}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#F7F7F5] text-xs uppercase tracking-widest text-[#74787B]">
                  No Product Image Uploaded
                </div>
              )}

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {product.badge && (
                  <span className="inline-block bg-[#739376] text-[#0A1020] text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-[3px]">
                    {product.badge}
                  </span>
                )}
                {product.inStock && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-white/95 border border-emerald-300 text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                    <CheckCircle2 size={12} /> In Stock
                  </span>
                )}
              </div>

              {/* Wishlist Button */}
              <button
                onClick={() => toggleWishlist(product.id)}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 border border-[#E5E5E2] flex items-center justify-center text-[#373B3E] hover:text-[#4A6B4E] transition-colors"
                aria-label="Save to Wishlist"
              >
                <Heart size={18} className={wish ? 'fill-[#739376] text-[#739376]' : ''} />
              </button>
            </div>

            {/* Thumbnail Navigation Strip */}
            <div className="grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`relative aspect-[4/3] rounded-[4px] border overflow-hidden bg-white transition-all ${
                    selectedImage === idx
                      ? 'border-[#4A6B4E] ring-1 ring-[#4A6B4E]'
                      : 'border-[#E5E5E2] hover:border-[#17191B]/40 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`Angle ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>

            {/* Workshop Preparation Box */}
            <div className="p-4 rounded-[4px] bg-white border border-[#E5E5E2] flex items-start gap-3.5">
              <Wrench size={20} className="text-[#4A6B4E] flex-shrink-0 mt-0.5" />
              <div className="text-xs">
                <h4 className="font-light text-sm text-[#17191B]">
                  Workshop Pre-Delivery Inspection
                </h4>
                <p className="text-[#373B3E] mt-0.5 leading-relaxed">
                  Every complete mountain bike is unboxed, built, indexed, and safety-checked by our Chesterfield workshop team before dispatch in protective bike packaging.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Commercial Buying Box (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#4A6B4E]">
                  {product.brand} · {product.category}
                </span>
                <span className="text-xs font-mono text-[#74787B]">SKU: PK-{product.id}9027</span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-light text-[#17191B] tracking-tight leading-tight">
                {product.name}
              </h1>

              {(() => {
                const brandLinks = getBrandDiscoveryLinksForProduct(product.slug, product.brand)
                if (brandLinks.length === 0) return null
                const primaryLink = brandLinks[0]
                return (
                  <Link
                    to={primaryLink.href}
                    className="mt-3 inline-flex items-center gap-2 rounded-[4px] bg-[#F7F7F5] border border-[#E5E5E2] px-3 py-1.5 text-xs text-[#373B3E] hover:border-[#E65B27] hover:text-[#E65B27] transition-colors"
                  >
                    <span className="font-semibold text-[#E65B27] uppercase tracking-wider text-[10px]">
                      {primaryLink.brandName}
                    </span>
                    <span>{primaryLink.label}</span>
                    <ArrowRight size={12} />
                  </Link>
                )
              })()}

              {/* Reviews & Social Proof (only when verified reviews exist) */}
              {product.reviewsCount > 0 && product.rating ? (
                <div className="flex items-center gap-3 mt-3">
                  <div className="flex items-center text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={15}
                        className={i < Math.round(product.rating) ? 'fill-amber-500' : 'text-[#E5E5E2]'}
                      />
                    ))}
                  </div>
                  <span className="font-semibold text-xs text-[#17191B]">
                    {Number(product.rating).toFixed(1)} / 5.0
                  </span>
                  <span className="text-[#74787B] text-xs">
                    ({product.reviewsCount} Verified Rider Reviews)
                  </span>
                </div>
              ) : null}
            </div>

            {/* Price & Savings */}
            <div className="p-4 rounded-[4px] bg-white border border-[#E5E5E2] space-y-2">
              <div className="flex items-baseline gap-3">
                <span className="font-semibold text-3xl sm:text-4xl text-[#17191B] tabular-nums">
                  £{product.price.toLocaleString()}
                </span>
                {hasSale && (
                  <>
                    <span className="text-[#74787B] text-lg line-through tabular-nums">
                      £{product.rrp.toLocaleString()}
                    </span>
                    <span className="text-[#4A6B4E] text-xs font-semibold uppercase tracking-wider">
                      Save £{saveAmount}
                    </span>
                  </>
                )}
              </div>

              <div className="pt-2 border-t border-[#E5E5E2] flex items-center justify-between text-xs">
                <span className="text-[#373B3E]">
                  Includes UK VAT · Free UK delivery over £50
                </span>
                <Link to="/info/finance" className="text-[#4A6B4E] font-semibold uppercase tracking-wider hover:underline">
                  Payment &amp; Finance Info →
                </Link>
              </div>
            </div>

            {/* Stock & Dispatch Status */}
            <div className="space-y-1.5 text-xs">
              <div
                className={`flex items-center gap-2 font-semibold uppercase tracking-wider ${
                  product.inStock ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                <Clock size={15} />
                <span>
                  {product.inStock
                    ? 'In stock — workshop dispatch available'
                    : 'Currently out of stock'}
                </span>
              </div>
              <p className="text-[#74787B] text-xs">
                30-day returns policy · Full manufacturer warranty
              </p>
            </div>

            {/* Frame Size Selector with Size Guide */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="font-semibold text-xs uppercase tracking-wider text-[#17191B]">
                  Select Frame Size: <span className="text-[#4A6B4E]">{selectedSize}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowSizeModal(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold uppercase text-[#4A6B4E] hover:underline"
                >
                  <Ruler size={13} />
                  Size &amp; Rider Height Guide
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {['S', 'M', 'L', 'XL'].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`py-3 rounded-[4px] border font-semibold text-sm uppercase transition-all flex flex-col items-center justify-center ${
                      selectedSize === size
                        ? 'bg-[#17191B] border-[#17191B] text-white'
                        : 'bg-white border-[#E5E5E2] text-[#373B3E] hover:border-[#17191B] hover:text-[#17191B]'
                    }`}
                  >
                    <span>{size}</span>
                    <span className="text-[9px] opacity-75 font-normal normal-case">
                      {size === 'S' && "5'2\"-5'6\""}
                      {size === 'M' && "5'6\"-5'10\""}
                      {size === 'L' && "5'10\"-6'2\""}
                      {size === 'XL' && "6'2\"-6'6\""}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity and Primary Add to Basket Button */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-3">
                {/* Quantity Spinner */}
                <div className="flex items-center border border-[#E5E5E2] rounded-[4px] overflow-hidden bg-white flex-shrink-0">
                  <button
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className="w-11 h-12 flex items-center justify-center text-[#373B3E] hover:text-[#17191B] hover:bg-[#F7F7F5] text-sm font-medium"
                  >
                    −
                  </button>
                  <span className="w-10 h-12 flex items-center justify-center font-mono font-medium text-[#17191B] text-sm">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(q => q + 1)}
                    className="w-11 h-12 flex items-center justify-center text-[#373B3E] hover:text-[#17191B] hover:bg-[#F7F7F5] text-sm font-medium"
                  >
                    +
                  </button>
                </div>

                {/* Add to Basket */}
                <motion.button
                  onClick={handleAddToCart}
                  disabled={!product.inStock}
                  whileTap={product.inStock ? { scale: 0.98 } : undefined}
                  className={`flex-1 flex items-center justify-center gap-2 h-12 rounded-[4px] font-semibold text-sm uppercase tracking-wider transition-colors ${
                    !product.inStock
                      ? 'bg-[#E5E5E2] border border-[#E5E5E2] text-[#74787B] cursor-not-allowed'
                      : addedToCart
                        ? 'bg-emerald-700 text-white'
                        : 'bg-[#739376] hover:bg-[#87A88A] text-[#0A1020]'
                  }`}
                >
                  <ShoppingCart size={17} />
                  {!product.inStock ? 'Out of Stock' : addedToCart ? 'Added to Basket!' : 'Add to Basket'}
                </motion.button>
              </div>

              {/* 3 Core Trust Badges */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E5E5E2] text-center text-xs">
                <div className="p-2.5 rounded-[4px] bg-white border border-[#E5E5E2]">
                  <Truck size={16} className="mx-auto text-[#4A6B4E] mb-1" />
                  <span className="block font-semibold uppercase text-[10px] text-[#17191B]">Free UK Delivery</span>
                  <span className="text-[10px] text-[#74787B]">Over £50</span>
                </div>
                <div className="p-2.5 rounded-[4px] bg-white border border-[#E5E5E2]">
                  <ShieldCheck size={16} className="mx-auto text-[#4A6B4E] mb-1" />
                  <span className="block font-semibold uppercase text-[10px] text-[#17191B]">Warranty Included</span>
                  <span className="text-[10px] text-[#74787B]">Manufacturer</span>
                </div>
                <div className="p-2.5 rounded-[4px] bg-white border border-[#E5E5E2]">
                  <RotateCcw size={16} className="mx-auto text-[#4A6B4E] mb-1" />
                  <span className="block font-semibold uppercase text-[10px] text-[#17191B]">30-Day Returns</span>
                  <span className="text-[10px] text-[#74787B]">UK Policy</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Deep-Dive Technical Tabs (Overview, Full Specs, Geometry, Reviews) */}
      <div className="border-t border-[#E5E5E2] bg-white mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          {/* Tab Navigation */}
          <div className="flex border-b border-[#E5E5E2] gap-6 overflow-x-auto hide-scrollbar mb-8">
            {[
              { id: 'specs', label: 'Technical Specifications' },
              { id: 'overview', label: 'Overview & Highlights' },
              { id: 'geometry', label: 'Geometry Chart' },
              { id: 'reviews', label: `Customer Reviews (${product.reviewsCount || 0})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3.5 font-semibold text-sm uppercase tracking-wider relative transition-colors whitespace-nowrap ${
                  activeTab === tab.id ? 'text-[#17191B]' : 'text-[#74787B] hover:text-[#17191B]'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTabUnderline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#739376]"
                  />
                )}
              </button>
            ))}
          </div>

          {/* Tab 1: Technical Specifications Table */}
          {activeTab === 'specs' && (
            <div className="space-y-4">
              <h3 className="font-light text-lg text-[#17191B] mb-4">
                Full Component Specification
              </h3>
              <div className="border border-[#E5E5E2] rounded-[4px] overflow-hidden divide-y divide-[#E5E5E2]">
                {product.specs ? (
                  Object.entries(product.specs).map(([key, val], i) => (
                    <div key={key} className={`grid grid-cols-1 md:grid-cols-3 p-3.5 text-xs ${i % 2 === 0 ? 'bg-[#F7F7F5]' : 'bg-white'}`}>
                      <span className="font-semibold uppercase text-[#74787B]">{key}</span>
                      <span className="md:col-span-2 text-[#17191B]">{val}</span>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-[#74787B] text-sm">
                    Detailed component specifications are available for complete builds.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Overview & Technology */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div className="space-y-4">
                <h3 className="font-light text-lg text-[#17191B]">
                  Engineered for the Mountains
                </h3>
                <p className="text-[#373B3E] text-sm leading-relaxed">
                  {product.description}
                </p>
                <div className="p-4 bg-[#F7F7F5] border border-[#E5E5E2] rounded-[4px] space-y-2 mt-4">
                  <h4 className="font-light text-xs uppercase tracking-wider text-[#4A6B4E]">
                    Performance Highlights
                  </h4>
                  <ul className="space-y-2">
                    {(product.highlights || [
                      'High-modulus carbon frame engineering',
                      'Progressive enduro kinematics',
                      'Boost 148 hub spacing with maximum tyre clearance'
                    ]).map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-[#373B3E]">
                        <CheckCircle2 size={14} className="text-[#4A6B4E] flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-sm overflow-hidden border border-pb-border aspect-video bg-pb-black-mid">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          {/* Tab 3: Geometry Chart */}
          {activeTab === 'geometry' && (
            <div className="space-y-4">
              <h3 className="font-display font-light text-lg uppercase text-av-ivory mb-4">
                Frame Geometry & Dimensions (Size M)
              </h3>
              <div className="border border-pb-border rounded-sm overflow-hidden divide-y divide-pb-border/70">
                {product.geometry ? (
                  Object.entries(product.geometry).map(([key, val], i) => (
                    <div key={key} className={`grid grid-cols-2 p-3.5 text-xs ${i % 2 === 0 ? 'bg-pb-black/50' : 'bg-pb-black-card/50'}`}>
                      <span className="font-display font-700 uppercase text-pb-muted">{key}</span>
                      <span className="text-av-ivory font-mono font-light">{val}</span>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-pb-muted text-sm">
                    Geometry charts available on complete frame models.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 4: Customer Reviews */}
          {activeTab === 'reviews' && (
            <div className="space-y-6">
              {product.reviewsCount > 0 && product.rating ? (
                <div className="flex flex-col sm:flex-row items-center justify-between p-6 bg-pb-black border border-pb-border rounded-sm gap-6">
                  <div>
                    <h3 className="font-display font-light text-3xl text-av-ivory">
                      {Number(product.rating).toFixed(1)} <span className="text-base text-pb-muted font-normal">/ 5.0</span>
                    </h3>
                    <div className="flex items-center text-amber-400 gap-1 mt-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={16}
                          className={i < Math.round(product.rating) ? 'fill-amber-400' : 'text-pb-border'}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-pb-muted font-body mt-1">
                      Based on {product.reviewsCount} verified rider reviews
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-6 bg-pb-black border border-pb-border rounded-sm text-center space-y-2">
                  <p className="font-display font-700 text-sm uppercase text-av-ivory">
                    No Verified Customer Reviews Yet
                  </p>
                  <p className="text-xs text-pb-muted font-body">
                    Verified reviews appear here once customers have purchased and reviewed this product.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Frequently Bought Together / Related MTB Gear Rail */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-pb-border">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display font-light text-2xl uppercase tracking-tight text-av-ivory">
              Recommended MTB Gear & Upgrades
            </h3>
            <p className="text-pb-muted font-body text-xs mt-0.5">
              Essential protection, tyres, and trail spares matched for this build
            </p>
          </div>
          <Link to="/bikes" className="hidden sm:inline-flex items-center gap-1 text-xs font-display font-700 uppercase text-pb-orange hover:underline">
            View All Gear <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {relatedProducts.map((rel) => (
            <ProductCard key={rel.id} product={rel} />
          ))}
        </div>
      </div>

      {/* Frame Size Guide Modal */}
      <AnimatePresence>
        {showSizeModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-pb-black/80 backdrop-blur-md"
              onClick={() => setShowSizeModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-xl bg-pb-black-card border border-pb-border p-6 rounded-sm shadow-2xl z-10 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-pb-border">
                <h3 className="font-display font-light text-lg uppercase text-av-ivory">
                  Mountain Bike Frame Size & Rider Height Guide
                </h3>
                <button
                  onClick={() => setShowSizeModal(false)}
                  className="text-pb-muted hover:text-av-ivory"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs text-pb-silver font-body leading-relaxed">
                If you are between sizes: choose the smaller frame for a more agile, flickable trail ride, or choose the larger size for enhanced high-speed stability and reach.
              </p>

              <div className="border border-pb-border rounded overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-pb-black border-b border-pb-border font-display font-700 uppercase text-pb-muted">
                    <tr>
                      <th className="p-2.5">Frame Size</th>
                      <th className="p-2.5">Rider Height (Imperial)</th>
                      <th className="p-2.5">Rider Height (Metric)</th>
                      <th className="p-2.5">Inside Leg</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-pb-border/60">
                    {sizeGuideData.map(row => (
                      <tr key={row.size} className={selectedSize === row.size ? 'bg-pb-orange/10 font-light' : ''}>
                        <td className="p-2.5 text-pb-orange font-mono font-light">{row.size}</td>
                        <td className="p-2.5 text-av-ivory">{row.heightImperial}</td>
                        <td className="p-2.5 text-pb-silver">{row.heightMetric}</td>
                        <td className="p-2.5 text-pb-silver">{row.insideLeg}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setShowSizeModal(false)}
                  className="pb-btn-primary text-xs px-4 py-2"
                >
                  Confirm Size Selection
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
