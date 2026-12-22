"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { ArrowLeft, Compass, Search } from 'lucide-react'
import { useCart } from '../context/CartContext.jsx'

export default function NotFoundPage() {
  const { openSearch } = useCart()

  return (
    <div className="pt-[var(--pb-nav-height,112px)] min-h-[80vh] flex items-center justify-center px-4 bg-[#F7F7F5] text-[#17191B]">
      <div className="max-w-md w-full text-center py-16">
        <div className="w-16 h-16 rounded-full bg-[#739376]/15 border border-[#739376]/35 flex items-center justify-center mx-auto mb-6 text-[#4A6B4E]">
          <Compass size={32} />
        </div>
        <span className="font-mono text-[#4A6B4E] text-xs font-semibold uppercase tracking-widest">
          404 Error, Off Trail
        </span>
        <h1 className="text-3xl sm:text-4xl font-light text-[#17191B] mt-2 mb-3">
          Page Not Found
        </h1>
        <p className="text-[#373B3E] text-sm mb-8 leading-relaxed">
          The trail you&apos;re looking for has either moved or doesn&apos;t exist. Check your navigation or head back to our main mountain bike catalogue.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/bikes"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#739376] hover:bg-[#87A88A] text-[#0A1020] font-semibold text-xs uppercase tracking-wider py-3 px-6 transition-colors"
          >
            <ArrowLeft size={14} /> Back to Mountain Bikes
          </Link>
          <button
            onClick={openSearch}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[4px] bg-white border border-[#E5E5E2] hover:border-[#17191B] text-[#17191B] font-semibold text-xs uppercase tracking-wider py-3 px-6 transition-colors"
          >
            <Search size={14} /> Search Catalogue
          </button>
        </div>
      </div>
    </div>
  )
}
