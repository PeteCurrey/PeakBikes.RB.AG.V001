import { GA_ID } from '@/lib/analytics'
import { VAT_NUMBER } from './facts'

export interface SubprocessorEntry {
  id: string
  name: string
  category: string
  purpose: string
}

export interface CookieInventoryItem {
  name: string
  provider: string
  category: 'Essential' | 'Optional'
  purpose: string
  duration: string
}

export interface LegalCategory {
  id: string
  slug: string
  title: string
  description: string
  iconName: 'Globe' | 'ShoppingBag' | 'ShieldCheck' | 'Zap' | 'Scale'
  policySlugs: string[]
}

/** VAT is shown to customers only once a real VAT number has been entered in facts.ts. */
export function isVatRegistered(): boolean {
  return /^(GB)?\s*\d{3}\s*\d{4}\s*\d{2}$/i.test((VAT_NUMBER ?? '').trim())
}

/** Companies the code actually sends personal data to. */
export const PUBLIC_SUBPROCESSOR_REGISTER: SubprocessorEntry[] = [
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    category: 'Website hosting',
    purpose: 'Runs the website and handles each request to it',
  },
  {
    id: 'supabase',
    name: 'Supabase',
    category: 'Database and accounts',
    purpose: 'Stores orders, bookings, enquiries and customer accounts',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    category: 'Payments',
    purpose: 'Takes card payments and issues refunds',
  },
  {
    id: 'resend',
    name: 'Resend',
    category: 'Email',
    purpose: 'Sends order, booking, enquiry and newsletter emails',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    category: 'Shopping assistant',
    purpose: 'Writes the assistant’s replies from what you type, when AI answers are switched on',
  },
  ...(GA_ID ? [{ id: 'google-analytics', name: 'Google Analytics', category: 'Analytics', purpose: 'Counts visits and pages viewed, only if you allow analytics' }] : []),
]

/** Everything the site keeps in the browser. Update this when the code changes. */
export const COOKIE_INVENTORY: CookieInventoryItem[] = [
  {
    name: 'pb_cart',
    provider: 'Peak Bikes',
    category: 'Essential',
    purpose: 'Keeps your basket between visits',
    duration: 'Until you clear it',
  },
  {
    name: 'pb_wishlist',
    provider: 'Peak Bikes',
    category: 'Essential',
    purpose: 'Keeps the items you saved',
    duration: 'Until you clear it',
  },
  {
    name: 'pb_checkout_attempt',
    provider: 'Peak Bikes',
    category: 'Essential',
    purpose: 'Stops one checkout from creating two orders',
    duration: 'Until you close the tab',
  },
  {
    name: GA_ID ? 'pb_cookie_consent_v2' : 'pb_cookie_consent_v1',
    provider: 'Peak Bikes',
    category: 'Essential',
    purpose: 'Remembers your privacy choices',
    duration: 'Until you clear it',
  },
  {
    name: 'pb-banner-dismissed',
    provider: 'Peak Bikes',
    category: 'Essential',
    purpose: 'Keeps the notice at the top of the page closed',
    duration: 'Until you close the tab',
  },
  {
    name: 'pb_trail_assistant_messages_v1, pb_chat_dismissed_nudges_v1',
    provider: 'Peak Bikes',
    category: 'Essential',
    purpose: 'Keeps your chat with the shopping assistant and the prompts you closed',
    duration: 'Until you close the tab',
  },
  {
    name: 'sb-*-auth-token',
    provider: 'Supabase, set on our site',
    category: 'Essential',
    purpose: 'Keeps you signed in to your account',
    duration: 'Until you sign out or it expires',
  },
  {
    name: '__stripe_mid, __stripe_sid',
    provider: 'Stripe',
    category: 'Essential',
    purpose: 'Helps Stripe prevent card fraud at checkout',
    duration: 'Set by Stripe',
  },
  {
    name: 'pb_visitor_trail_v1',
    provider: 'Peak Bikes',
    category: 'Optional',
    purpose: 'Remembers products you viewed, so the assistant can compare them',
    duration: 'Until you close the tab',
  },
  {
    name: 'pb_brand_attribution',
    provider: 'Peak Bikes',
    category: 'Optional',
    purpose: 'Remembers which brand page led you to a product',
    duration: 'Until you close the tab',
  },
  ...(GA_ID ? [{ name: '_ga, _ga_*', provider: 'Google Analytics', category: 'Optional' as const, purpose: 'Counts visits and the pages people use', duration: 'Up to 2 years, or until you turn analytics off' }] : []),
]

export const LEGAL_CATEGORIES: LegalCategory[] = [
  {
    id: 'ecommerce-orders',
    slug: 'ecommerce-orders',
    title: 'Buying and Booking',
    description: 'Terms of sale, delivery, returns, faulty goods and prices.',
    iconName: 'ShoppingBag',
    policySlugs: ['terms-of-sale', 'shipping-delivery', 'returns-refunds', 'warranty', 'pricing'],
  },
  {
    id: 'privacy-data',
    slug: 'privacy-data',
    title: 'Privacy',
    description: 'What we collect, why, who handles it and how to use your rights.',
    iconName: 'ShieldCheck',
    policySlugs: ['privacy', 'cookies', 'data-rights', 'subprocessors', 'security'],
  },
  {
    id: 'using-peak-bikes',
    slug: 'using-peak-bikes',
    title: 'Using This Website',
    description: 'Website terms, acceptable use, accessibility and the shopping assistant.',
    iconName: 'Globe',
    policySlugs: ['terms-of-use', 'acceptable-use', 'accessibility', 'automated-assistant'],
  },
  {
    id: 'safety-ebike',
    slug: 'safety-ebike',
    title: 'E-Bike Safety and Recycling',
    description: 'Looking after batteries, and recycling electrical items.',
    iconName: 'Zap',
    policySlugs: ['ebike-battery-safety', 'weee-recycling'],
  },
  {
    id: 'complaints',
    slug: 'complaints',
    title: 'Complaints',
    description: 'How to tell us that something has gone wrong.',
    iconName: 'Scale',
    policySlugs: ['complaints'],
  },
]
