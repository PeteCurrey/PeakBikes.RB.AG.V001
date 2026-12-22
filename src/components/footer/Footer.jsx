"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { Mountain, Instagram, Facebook, Youtube, Twitter, ArrowRight } from 'lucide-react'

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
      { label: 'Servicing Overview', url: '/services' },
      { label: 'Workshop Service Plans', url: '/services/plans' },
      { label: 'Repairs & Maintenance', url: '/services/repairs' },
      { label: 'Book Workshop Service', url: '/services/workshop-booking' },
      { label: 'Peak Bikes Mobile', url: '/mobile-bike-shop' },
      { label: 'Mobile Coverage Areas', url: '/mobile-bike-shop/areas' },
      { label: 'Book Mobile Service', url: '/mobile-bike-shop/book' },
      { label: 'Mobile FAQs', url: '/mobile-bike-shop/faq' },
    ],
  },
  about: {
    title: 'Policies & Legal',
    links: [
      { label: 'Legal & Governance Centre', url: '/legal' },
      { label: 'Terms & Conditions of Sale', url: '/legal/terms-of-sale' },
      { label: 'Returns & 30-Day Exchanges', url: '/legal/returns-refunds' },
      { label: 'UK GDPR Privacy Notice', url: '/legal/privacy' },
      { label: 'Cookie Policy', url: '/legal/cookies' },
      { label: 'Responsible AI Policy', url: '/legal/ai' },
      { label: 'E-MTB Battery Safety', url: '/legal/ebike-battery-safety' },
    ],
  },
}

const socials = [
  { icon: Instagram, label: 'Instagram', url: '#' },
  { icon: Facebook,  label: 'Facebook',  url: '#' },
  { icon: Youtube,   label: 'YouTube',   url: '#' },
  { icon: Twitter,   label: 'X / Twitter', url: '#' },
]

const trustBadges = ['Visa', 'Mastercard', 'Amex', 'Stripe Checkout']

export default function Footer() {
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
              Specialist mountain bikes, components, and workshop servicing in Chesterfield. Free UK delivery on orders over £50.
            </p>
            {/* Socials */}
            <div className="flex items-center gap-2">
              {socials.map(({ icon: Icon, label, url }) => (
                <a
                  key={label}
                  href={url}
                  aria-label={label}
                  className="w-8 h-8 rounded-sm bg-white/5 border border-white/15 flex items-center justify-center text-[#E5E5E2]/70 hover:text-white hover:border-[#E65B27] hover:bg-[#E65B27]/15 transition-all duration-200"
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.values(footerLinks).map((section) => (
            <div key={section.title}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">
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
          <div className="flex items-center gap-3 flex-wrap justify-center">
            {trustBadges.map((badge) => (
              <span
                key={badge}
                className="text-[10px] font-medium uppercase tracking-wider text-[#E5E5E2]/70 border border-white/15 rounded px-2 py-0.5"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 pb-5">
          <p className="font-body text-[#E5E5E2]/60 text-[11px] leading-relaxed">
            Peak Bikes · Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD, United Kingdom.
          </p>
        </div>
      </div>
    </footer>
  )
}
