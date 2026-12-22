"use client"

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Mail, CheckCircle } from 'lucide-react'

export default function NewsletterBanner() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [focused, setFocused] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (email) {
      setSubmitted(true)
    }
  }

  return (
    <section className="relative py-16 sm:py-20 bg-[#17191B] text-[#F7F7F5] overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=1600&q=80"
          alt=""
          role="presentation"
          className="w-full h-full object-cover opacity-20"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#17191B] via-[#17191B]/95 to-[#17191B]/80" />
      </div>

      <div className="relative max-w-7xl mx-auto px-6">
        <div className="max-w-xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-[#739376] mb-3 flex items-center gap-2">
              <Mail size={13} />
              Newsletter
            </p>
            <h2 className="text-3xl sm:text-5xl font-light tracking-tight text-white mb-3">
              Trail Notes &amp; Stock Drops
            </h2>
            <p className="text-[#E5E5E2] text-base mb-6 leading-relaxed">
              Be first to hear about new bike arrivals, seasonal workshop offers, and technical riding guides from our Chesterfield team.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.15 }}
          >
            {!submitted ? (
              <form onSubmit={handleSubmit} className="flex gap-0 max-w-md">
                <div className="flex-1 relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    placeholder="Your email address"
                    aria-label="Email address"
                    required
                    className="w-full h-12 px-4 bg-white text-[#17191B] text-sm placeholder:text-[#74787B] outline-none rounded-l-[4px]"
                    style={{
                      border: `1.5px solid ${focused ? '#739376' : '#E5E5E2'}`,
                      borderRight: 'none',
                      transition: 'border-color 0.2s ease',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  className="bg-[#739376] hover:bg-[#87A88A] text-[#0A1020] font-medium text-sm uppercase tracking-wider rounded-r-[4px] h-12 px-5 flex items-center gap-2 flex-shrink-0 transition-colors"
                >
                  Sign Up
                  <ArrowRight size={14} />
                </button>
              </form>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-3 text-emerald-400 font-medium"
              >
                <CheckCircle size={20} className="flex-shrink-0" />
                Thanks for subscribing to Peak Bikes updates.
              </motion.div>
            )}

            <p className="mt-3 text-[#E5E5E2]/65 text-xs">
              By signing up you agree to our Privacy Policy. Unsubscribe at any time.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
