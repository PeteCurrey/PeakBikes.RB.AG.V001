"use client"

import { publicBrandName } from '@/config/facts'
import React, { useState, useMemo } from 'react'
import { useParams, usePathname, useSearchParams } from 'next/navigation'
import { SlidersHorizontal, X } from 'lucide-react'
import { PageHero } from '../components/layout/PageHero'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'
import { Link } from '@/lib/next-link'
import ProductCard from '../components/ui/ProductCard.jsx'
import { EmptyCatalogueState } from '../components/ui/EmptyCatalogueState'

const SECTIONS = [
  { label: 'Bikes', href: '/bikes' },
  { label: 'Components', href: '/components' },
  { label: 'Clothing', href: '/clothing' },
  { label: 'Helmets', href: '/helmets' },
  { label: 'Accessories', href: '/accessories' },
  { label: 'Brands', href: '/brands' },
]

const categoryOptions = ['All', 'Full Suspension', 'Hardtail', 'Electric MTB', 'Components', 'Clothing', 'Helmets', 'Accessories']
const wheelSizeOptions = ['29"', '27.5"', 'Mullet (29/27.5")', '26"', '24"']
const travelOptions = ['100mm', '140mm', '160mm', '170mm', '200mm']
const materialOptions = ['Carbon', 'Alloy']
const brandOptions = ['Peak Bikes', 'Shimano', 'DT Swiss', 'Renthal']
const sortOptions = ['Recommended', 'Price: Low to High', 'Price: High to Low', 'Newest First']

// Mapping from route slug to display title & category config
const subcategoryMap = {
  // Bikes
  'full-suspension': { title: 'Full Suspension Mountain Bikes', category: 'Full Suspension' },
  'hardtail': { title: 'Hardtail Mountain Bikes', category: 'Hardtail' },
  'downhill': { title: 'Downhill & Gravity Mountain Bikes', category: 'Full Suspension', subcat: 'downhill' },
  'electric': { title: 'Electric Mountain Bikes (e-MTB)', category: 'Electric MTB' },
  'dirt-jump': { title: 'Dirt Jump & Pumptrack Bikes', category: 'Hardtail', subcat: 'dirt-jump' },
  'kids': { title: 'Youth & Junior Mountain Bikes', category: 'Hardtail', subcat: 'kids' },
  'mountain': { title: 'Mountain Bikes', category: 'All' },

  // Components
  'forks': { title: 'MTB Suspension Forks', category: 'Components', subcat: 'forks' },
  'shocks': { title: 'MTB Rear Shocks', category: 'Components', subcat: 'shocks' },
  'groupsets': { title: 'MTB Drivetrains & Groupsets', category: 'Components', subcat: 'groupsets' },
  'brakes': { title: 'Hydraulic MTB Disc Brakes', category: 'Components', subcat: 'brakes' },
  'wheels': { title: 'MTB Wheels & Wheelsets', category: 'Components', subcat: 'wheels' },
  'tyres': { title: 'MTB Tyres & Tubeless', category: 'Components', subcat: 'tyres' },
  'cockpit': { title: 'Handlebars, Stems & Cockpit', category: 'Components', subcat: 'cockpit' },
  'pedals': { title: 'Flat & Clip-In MTB Pedals', category: 'Components', subcat: 'pedals' },

  // Helmets & Protection
  'full-face': { title: 'Full Face MTB Helmets', category: 'Helmets', subcat: 'full-face' },
  'trail': { title: 'Trail & Enduro MTB Helmets', category: 'Helmets', subcat: 'trail' },
  'pads': { title: 'Knee & Elbow Armor Pads', category: 'Clothing', subcat: 'pads' },
  'body-armour': { title: 'Body Armour & Torso Protection', category: 'Clothing', subcat: 'body-armour' },
  'goggles': { title: 'MTB Goggles & Eyewear', category: 'Accessories', subcat: 'goggles' },

  // Clothing
  'jackets': { title: 'Waterproof MTB Jackets', category: 'Clothing', subcat: 'jackets' },
  'shorts': { title: 'MTB Trail Shorts & Pants', category: 'Clothing', subcat: 'shorts' },
  'jerseys': { title: 'Technical MTB Jerseys', category: 'Clothing', subcat: 'jerseys' },
  'shoes': { title: 'Flat Pedal & Clipless MTB Shoes', category: 'Clothing', subcat: 'shoes' },
  'gloves': { title: 'MTB Gloves', category: 'Clothing', subcat: 'gloves' },
  'base-layers': { title: 'Merino & Thermal Trail Base Layers', category: 'Clothing', subcat: 'base-layers' },

  // Accessories
  'mudguards': { title: 'MTB Mudguards & Fenders', category: 'Accessories', subcat: 'mudguards' },
  'tubeless': { title: 'Tubeless Sealant & Repair Kits', category: 'Accessories', subcat: 'tubeless' },
  'hydration': { title: 'MTB Hydration & Hip Packs', category: 'Accessories', subcat: 'hydration' },
  'tools': { title: 'Trail Multi-Tools & Pumps', category: 'Accessories', subcat: 'tools' },
  'lights': { title: 'High-Power MTB Night Lights', category: 'Accessories', subcat: 'lights' },
  'cleaning': { title: 'Bike Cleaner & Workshop Lubes', category: 'Accessories', subcat: 'cleaning' },
}

export default function PlpPage({ title: defaultTitle = undefined, category: initialCategory = undefined, saleOnly = false, bikesOnly = false }) {
  const { products } = useStorefrontCatalogue()
  const { subcat, brandSlug } = useParams() || {}
  const pathname = usePathname() || ''
  const searchParams = useSearchParams()
  const location = { pathname }

  // Inferred states from URL and params
  const isSalePath = saleOnly || location.pathname.startsWith('/sale')
  const catParam = searchParams.get('cat') || searchParams.get('category')
  const subcatParam = searchParams.get('subcat')
  const sortParam = searchParams.get('sort')
  const brandParam = searchParams.get('brand')

  // Derive subcategory info if route matches
  const activeSubcatSlug = subcat || subcatParam
  const subcatInfo = activeSubcatSlug ? subcategoryMap[activeSubcatSlug] : null
  const matchedBrand = publicBrandName(brandSlug || brandParam)

  // Compute Page Title
  const pageTitle = useMemo(() => {
    if (matchedBrand) return `${matchedBrand} Mountain Bikes & Parts`
    if (subcatInfo) return subcatInfo.title
    if (isSalePath) return 'Seasonal Offers & Outlet'
    if (defaultTitle) return defaultTitle
    if (location.pathname.startsWith('/clothing')) return 'MTB Trail Apparel & Protection'
    if (location.pathname.startsWith('/helmets')) return 'MTB Helmets & Head Protection'
    if (location.pathname.startsWith('/components')) return 'Mountain Bike Components'
    if (location.pathname.startsWith('/accessories')) return 'MTB Trail Accessories'
    if (location.pathname.startsWith('/bikes')) return 'Mountain Bikes'
    return 'Mountain Bikes & Gear'
  }, [subcatInfo, matchedBrand, isSalePath, defaultTitle, location.pathname])

  // Initial category calculation
  const defaultCategory = useMemo(() => {
    if (subcatInfo?.category) return subcatInfo.category
    if (initialCategory) return initialCategory
    if (catParam) {
      if (catParam === 'bikes') return 'All'
      if (catParam === 'Electric MTB') return 'Electric MTB'
      if (catParam === 'Full Suspension') return 'Full Suspension'
      if (catParam === 'Hardtail') return 'Hardtail'
      if (catParam === 'components') return 'Components'
      if (catParam === 'clothing') return 'Clothing'
      if (catParam === 'helmets') return 'Helmets'
      if (catParam === 'accessories') return 'Accessories'
    }
    if (location.pathname === '/clothing') return 'Clothing'
    if (location.pathname === '/helmets') return 'Helmets'
    if (location.pathname === '/components') return 'Components'
    if (location.pathname === '/accessories') return 'Accessories'
    if (location.pathname === '/bikes/full-suspension') return 'Full Suspension'
    if (location.pathname === '/bikes/hardtail') return 'Hardtail'
    if (location.pathname === '/bikes/electric') return 'Electric MTB'
    return 'All'
  }, [subcatInfo, initialCategory, catParam, location.pathname])

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState(defaultCategory)
  const [selectedSubcat, setSelectedSubcat] = useState(subcatInfo?.subcat || null)
  const [selectedWheelSize, setSelectedWheelSize] = useState([])
  const [selectedTravel, setSelectedTravel] = useState([])
  const [selectedMaterial, setSelectedMaterial] = useState([])
  const [selectedBrands, setSelectedBrands] = useState(matchedBrand ? [matchedBrand] : [])
  const [inStockOnly, setInStockOnly] = useState(false)
  const [maxPrice, setMaxPrice] = useState(7000)

  // View & sort
  const initialSort = sortParam === 'new' ? 'Newest First' : 'Recommended'
  const [sortBy, setSortBy] = useState(initialSort)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  // Reset the filters when the route changes
  const routeKey = JSON.stringify([defaultCategory, activeSubcatSlug, matchedBrand])
  const [filtersRouteKey, setFiltersRouteKey] = useState(routeKey)
  if (filtersRouteKey !== routeKey) {
    setFiltersRouteKey(routeKey)
    setSelectedCategory(defaultCategory)
    setSelectedSubcat(subcatInfo?.subcat || null)
    setSelectedBrands(matchedBrand ? [matchedBrand] : [])
  }

  // Toggle helper
  const toggleItem = (list, setList, item) => {
    if (list.includes(item)) {
      setList(list.filter(i => i !== item))
    } else {
      setList([...list, item])
    }
  }

  const clearAllFilters = () => {
    setSelectedCategory('All')
    setSelectedSubcat(null)
    setSelectedWheelSize([])
    setSelectedTravel([])
    setSelectedMaterial([])
    setSelectedBrands([])
    setInStockOnly(false)
    setMaxPrice(7000)
  }

  const hasActiveFilters =
    (selectedCategory !== 'All' && selectedCategory !== defaultCategory) ||
    selectedSubcat !== null ||
    selectedWheelSize.length > 0 ||
    selectedTravel.length > 0 ||
    selectedMaterial.length > 0 ||
    (selectedBrands.length > 0 && !matchedBrand) ||
    inStockOnly ||
    maxPrice < 7000

  // Filter & sort logic
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      // Sale filter
      if (isSalePath) {
        const isSale = p.rrp && p.rrp > p.price
        if (!isSale) return false
      }

      // Department / Category filter
      if (selectedCategory !== 'All') {
        if (p.category !== selectedCategory) return false
      } else if ((bikesOnly || catParam === 'bikes') && !selectedSubcat) {
        if (!['Full Suspension', 'Hardtail', 'Electric MTB'].includes(p.category)) return false
      }

      // Subcategory filter (e.g. forks, brakes, jackets, pads, downhill)
      if (selectedSubcat) {
        if (p.subcategory !== selectedSubcat) return false
      }

      // Wheel size filter
      if (selectedWheelSize.length > 0) {
        if (!p.wheelSize || !selectedWheelSize.includes(p.wheelSize)) return false
      }

      // Travel filter
      if (selectedTravel.length > 0) {
        if (!p.travel || !selectedTravel.includes(p.travel)) return false
      }

      // Material filter
      if (selectedMaterial.length > 0) {
        if (!p.frameMaterial || !selectedMaterial.includes(p.frameMaterial)) return false
      }

      // Brand filter
      if (selectedBrands.length > 0) {
        if (!selectedBrands.includes(p.brand)) return false
      }

      // In stock
      if (inStockOnly && !p.inStock) return false

      // Max price
      if (p.price > maxPrice) return false

      return true
    }).sort((a, b) => {
      if (sortBy === 'Price: Low to High') return a.price - b.price
      if (sortBy === 'Price: High to Low') return b.price - a.price
      if (sortBy === 'Top Customer Rated') return (b.rating || 0) - (a.rating || 0)
      if (sortBy === 'Newest First') return b.id - a.id
      return 0 // Recommended default
    })
  }, [products, bikesOnly, catParam, isSalePath, selectedCategory, selectedSubcat, selectedWheelSize, selectedTravel, selectedMaterial, selectedBrands, inStockOnly, maxPrice, sortBy])

  const filterCount =
    (selectedSubcat ? 1 : 0) + selectedWheelSize.length + selectedTravel.length + selectedMaterial.length +
    (matchedBrand ? 0 : selectedBrands.length) + (inStockOnly ? 1 : 0) + (maxPrice < 7000 ? 1 : 0)
  const activeFilters = [
    selectedSubcat && { label: selectedSubcat.replace(/-/g, ' '), clear: () => setSelectedSubcat(null) },
    ...selectedWheelSize.map((v) => ({ label: `Wheel ${v}`, clear: () => toggleItem(selectedWheelSize, setSelectedWheelSize, v) })),
    ...selectedTravel.map((v) => ({ label: `Travel ${v}`, clear: () => toggleItem(selectedTravel, setSelectedTravel, v) })),
    ...selectedMaterial.map((v) => ({ label: `Frame ${v}`, clear: () => toggleItem(selectedMaterial, setSelectedMaterial, v) })),
    ...selectedBrands.map((v) => ({ label: v, clear: () => toggleItem(selectedBrands, setSelectedBrands, v) })),
    inStockOnly && { label: 'In stock', clear: () => setInStockOnly(false) },
    maxPrice < 7000 && { label: `Up to £${maxPrice.toLocaleString()}`, clear: () => setMaxPrice(7000) },
  ].filter(Boolean)
  const section = SECTIONS.find((item) => location.pathname.startsWith(item.href))
  const crumbs = [{ label: 'Home', href: '/' }]
  if (section && section.href !== location.pathname) crumbs.push(section)
  crumbs.push({ label: pageTitle })

  return (
    <div className="min-h-screen bg-page">
      <PageHero title={pageTitle} crumbs={crumbs} />

      {products.length === 0 ? (
        <EmptyCatalogueState />
      ) : (
        <div className="wrap py-6 lg:py-10">
          <div className="hide-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-4 sm:mx-0 sm:px-0" role="group" aria-label="Category">
            {(bikesOnly ? ['All', 'Full Suspension', 'Hardtail', 'Electric MTB'] : categoryOptions).map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={selectedCategory === cat}
                onClick={() => {
                  setSelectedCategory(cat)
                  setSelectedSubcat(null)
                }}
                className={`min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-medium ${
                  selectedCategory === cat ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:border-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
            <p role="status" className="text-base text-body">
              {filteredProducts.length === 1 ? '1 product' : `${filteredProducts.length} products`}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen((open) => !open)}
                aria-expanded={mobileFilterOpen}
                aria-controls="product-filters"
                className="btn btn-secondary px-4 lg:hidden"
              >
                <SlidersHorizontal size={16} /> Filters{filterCount > 0 ? ` (${filterCount})` : ''}
              </button>
              <label htmlFor="product-sort" className="sr-only">Sort by</label>
              <select
                id="product-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-11 max-w-[11rem] rounded border border-line-strong bg-surface px-3 text-sm font-medium text-ink"
              >
                {sortOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>
          </div>

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-4">
              {activeFilters.map((filter) => (
                <button
                  key={filter.label}
                  type="button"
                  onClick={filter.clear}
                  aria-label={`Remove filter: ${filter.label}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-sage px-4 text-sm font-medium text-ink hover:bg-brand-pale"
                >
                  {filter.label} <X size={14} />
                </button>
              ))}
              <button type="button" onClick={clearAllFilters} className="min-h-[44px] px-2 text-sm font-semibold text-brand underline-offset-4 hover:underline">
                Clear all
              </button>
            </div>
          )}

          <div className="flex flex-col gap-6 pt-6 lg:flex-row lg:items-start lg:gap-8">
            <div id="product-filters" className={`${mobileFilterOpen ? 'block' : 'hidden'} w-full shrink-0 space-y-6 rounded border border-line bg-surface p-5 lg:block lg:w-64`}>
              <h2 className="text-lg font-medium">Filters</h2>
              <Check label="In stock only" checked={inStockOnly} onChange={() => setInStockOnly(!inStockOnly)} />
              <CheckGroup title="Wheel size" options={wheelSizeOptions} selected={selectedWheelSize} onToggle={(v) => toggleItem(selectedWheelSize, setSelectedWheelSize, v)} />
              <CheckGroup title="Suspension travel" options={travelOptions} selected={selectedTravel} onToggle={(v) => toggleItem(selectedTravel, setSelectedTravel, v)} />
              <CheckGroup title="Frame material" options={materialOptions} selected={selectedMaterial} onToggle={(v) => toggleItem(selectedMaterial, setSelectedMaterial, v)} />
              <CheckGroup title="Brand" options={brandOptions} selected={selectedBrands} onToggle={(v) => toggleItem(selectedBrands, setSelectedBrands, v)} />
              <div>
                <label htmlFor="max-price" className="flex justify-between text-sm font-semibold">
                  <span>Highest price</span>
                  <span className="tabular-nums">£{maxPrice.toLocaleString()}</span>
                </label>
                <input
                  id="max-price"
                  type="range"
                  min="20"
                  max="7000"
                  step="20"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="mt-2 h-6 w-full cursor-pointer accent-brand"
                />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              {filteredProducts.length === 0 ? (
                <div className="rounded border border-line bg-surface p-6 sm:p-10">
                  <h2 className="text-xl font-medium">{hasActiveFilters ? 'Nothing matches those filters' : 'We have none of these to order online yet'}</h2>
                  <p className="mt-2 text-base text-body">
                    {hasActiveFilters ? 'Take one off, or clear them all to see every product.' : 'Ask us about a part, or see what else we have.'}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    {hasActiveFilters
                      ? <button type="button" onClick={clearAllFilters} className="btn btn-primary">Clear all filters</button>
                      : pathname !== '/shop' && <Link to="/shop" className="btn btn-primary">See everything we sell</Link>}
                    <Link to="/info/contact" className="btn btn-secondary">Contact us</Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
                  <h2 className="sr-only">Products</h2>
                  {filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Check({ label, checked, onChange }) {
  return (
    <label className="flex min-h-[36px] cursor-pointer items-center gap-3 text-base text-body hover:text-ink">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-5 w-5 shrink-0 accent-brand" />
      {label}
    </label>
  )
}

function CheckGroup({ title, options, selected, onToggle }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">{title}</legend>
      {options.map((option) => (
        <Check key={option} label={option} checked={selected.includes(option)} onChange={() => onToggle(option)} />
      ))}
    </fieldset>
  )
}
