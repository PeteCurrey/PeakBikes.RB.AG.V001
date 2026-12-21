"use client"

import React from 'react'
import { Link } from "@/lib/next-link"
import { Mountain, Instagram, Facebook, Youtube, Twitter, ArrowRight } from 'lucide-react'

const footerLinks = {
  shop: {
    title: 'Shop MTB',
    links: [
      { label: 'Full Suspension MTBs', url: '/bikes/full-suspension' },
      { label: 'Hardtail Trail MTBs', url: '/bikes/hardtail' },
      { label: 'Electric MTBs (e-MTB)', url: '/bikes/electric' },
      { label: 'Downhill & Gravity', url: '/bikes/downhill' },
      { label: 'Youth & Junior MTBs', url: '/bikes/kids' },
      { label: 'Forks & Rear Shocks', url: '/components/forks' },
      { label: 'Hydraulic Disc Brakes', url: '/components/brakes' },
      { label: 'Full Face & Trail Helmets', url: '/helmets' },
      { label: 'Knee & Body Armour', url: '/clothing/pads' },
    ],
  },
  help: {
    title: 'Help & Services',
    links: [
      { label: 'Expert Advice', url: '/advice' },
      { label: '0% Finance', url: '/finance' },
      { label: 'Cycle to Work', url: '/cycle-to-work' },
      { label: 'Delivery Information', url: '/delivery' },
      { label: 'Returns & Exchanges', url: '/returns' },
      { label: 'Price Match', url: '/price-match' },
      { label: 'Contact Us', url: '/contact' },
      { label: 'FAQs', url: '/faq' },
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

const trustBadges = ['PayPal', 'Klarna', 'Visa', 'Mastercard', 'Amex']

export default function Footer() {
  return (
    <footer className="bg-pb-black border-t border-pb-border">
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
            <p className="font-body text-pb-muted text-sm leading-relaxed mb-5">
              Premium bikes and cycling gear for every rider. Expert advice, fast UK delivery, 0% finance available.
            </p>
            {/* Socials */}
            <div className="flex items-center gap-2">
              {socials.map(({ icon: Icon, label, url }) => (
                <a
                  key={label}
                  href={url}
                  aria-label={label}
                  className="w-8 h-8 rounded-sm bg-pb-black-card border border-pb-border flex items-center justify-center text-pb-muted hover:text-av-ivory hover:border-pb-orange/40 hover:bg-pb-orange/10 transition-all duration-200"
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.values(footerLinks).map((section) => (
            <div key={section.title}>
              <h3 className="font-display font-700 text-xs uppercase tracking-widest text-av-ivory mb-4">
                {section.title}
              </h3>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.url}
                      className="inline-block font-body font-light text-pb-muted text-sm hover:text-av-ivory av-link-underline transition-colors duration-200"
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
      <div className="border-t border-pb-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-body text-pb-muted text-xs text-center sm:text-left">
            © {new Date().getFullYear()} Peak Bikes Ltd. All Rights Reserved. Company No. 12345678 | VAT No. 123 4567 89
          </p>
          <div className="flex items-center gap-4">
            {/* Payment icons as text badges (replace with SVG icons) */}
            {trustBadges.map((badge) => (
              <span
                key={badge}
                className="font-display font-700 text-[9px] uppercase tracking-wider text-pb-muted/50 border border-pb-border/50 rounded px-2 py-0.5"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 pb-4">
          <p className="font-body text-pb-muted/50 text-[10px] leading-relaxed">
            Peak Bikes Ltd is authorised and regulated by the Financial Conduct Authority. Finance provided by Novuna Personal Finance and PayPal. Registered office: 1 Peak Street, Sheffield, S1 1AA.
          </p>
        </div>
      </div>
    </footer>
  )
}
