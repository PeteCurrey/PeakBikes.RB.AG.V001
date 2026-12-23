"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { Instagram, Facebook, Youtube, Twitter } from 'lucide-react'
import { SOCIAL_LINKS, WORKSHOP_ADDRESS_LINE } from '@/config/facts'
import { useCookieConsent } from '@/context/CookieConsentContext'

const footerLinks = {
  shop: {
    title: 'Shop Bikes & Gear',
    links: [
      { label: 'Shop Bikes Hub', url: '/bikes' },
      { label: 'Mountain Bikes', url: '/bikes/mountain' },
      { label: 'Road Bikes', url: '/bikes/road' },
      { label: 'Gravel Bikes', url: '/bikes/gravel' },
      { label: 'Electric Bikes', url: '/bikes/electric' },
      { label: "Kids' Bikes", url: '/bikes/kids' },
      { label: 'All Bikes Catalogue', url: '/bikes/all' },
      { label: 'MTB Components', url: '/components' },
      { label: 'Full Face & Trail Helmets', url: '/helmets' },
    ],
  },
  help: {
    title: 'Workshop & Services',
    links: [
      { label: 'Book a Service', url: '/services/workshop-booking' },
      { label: 'Workshop Overview', url: '/services' },
      { label: 'Service Plans', url: '/services/plans' },
      { label: 'Repairs & Maintenance', url: '/services/repairs' },
      { label: 'Mobile Service', url: '/mobile-bike-shop' },
    ],
  },
  about: {
    title: 'Help & Policies',
    links: [
      { label: 'Contact Us', url: '/info/contact' },
      { label: 'About Us', url: '/info/about' },
      { label: 'Delivery', url: '/legal/shipping-delivery' },
      { label: 'Returns & Refunds', url: '/legal/returns-refunds' },
      { label: 'Terms of Sale', url: '/legal/terms-of-sale' },
      { label: 'Privacy Notice', url: '/legal/privacy' },
      { label: 'Cookies', url: '/legal/cookies' },
      { label: 'E-Bike Battery Safety', url: '/legal/ebike-battery-safety' },
      { label: 'All Terms & Policies', url: '/legal' },
    ],
  },
}

const SOCIAL_ICONS = { Instagram, Facebook, YouTube: Youtube, X: Twitter }

export default function Footer() {
  const { openPreferences } = useCookieConsent()
  return (
    <footer className="bg-[#17191B] text-[#F7F7F5] border-t border-[#E5E5E2]/15">
      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-1">
            {/* Logo */}
            <Link to="/" className="inline-flex items-center mb-5 group" aria-label="Peak Bikes Home">
              <img
                src="/peak-bikes-logo.png"
                alt="Peak Bikes"
                className="h-9 w-auto object-contain transition-opacity duration-200 group-hover:opacity-85"
              />
            </Link>
            <p className="font-body text-[#E5E5E2]/80 text-sm leading-relaxed mb-5">
              Bikes, components and clothing online, and a workshop in Chesterfield. Free delivery on orders of £50 or more.
            </p>
            {/* Real profiles only: see SOCIAL_LINKS */}
            {SOCIAL_LINKS.length > 0 && (
              <div className="flex items-center gap-2">
                {SOCIAL_LINKS.map(({ network, url }) => {
                  const Icon = SOCIAL_ICONS[network]
                  return (
                    <a
                      key={network}
                      href={url}
                      aria-label={network}
                      className="w-8 h-8 rounded-sm bg-white/5 border border-white/15 flex items-center justify-center text-[#E5E5E2]/70 hover:text-white hover:border-[#739376] hover:bg-[#739376]/15 transition-all duration-200"
                    >
                      <Icon size={14} />
                    </a>
                  )
                })}
              </div>
            )}
          </div>

          {/* Link columns */}
          {Object.values(footerLinks).map((section) => (
            <div key={section.title}>
              <h3 className="text-xs font-light uppercase tracking-widest text-white mb-4">
                {section.title}
              </h3>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.url}
                      className="inline-block font-body font-normal text-[#E5E5E2]/75 text-sm hover:text-white transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom strip */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-body text-[#E5E5E2]/70 text-xs text-center sm:text-left">
            © {new Date().getFullYear()} Peak Bikes. All Rights Reserved.
          </p>
          <button
            type="button"
            onClick={openPreferences}
            className="text-sm text-[#E5E5E2]/80 underline underline-offset-4 hover:text-white"
          >
            Cookie preferences
          </button>
        </div>
        <div className="max-w-7xl mx-auto px-6 pb-5">
          <p className="font-body text-[#E5E5E2]/60 text-[11px] leading-relaxed">
            Peak Bikes · {WORKSHOP_ADDRESS_LINE}
          </p>
        </div>
      </div>
    </footer>
  )
}
