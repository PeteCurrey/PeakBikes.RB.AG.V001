export interface LegalEntityConfig {
  legalName: string
  brandName: string
  tradingStatement: string
  companyNumber: string
  vatNumber: string
  fcaStatement: string
  registeredOffice: {
    addressLines: string[]
    city: string
    postcode: string
    country: string
  }
  dataProtectionOfficer: {
    title: string
    email: string
    postalAddress: string
  }
  customerSupportEmail: string
  statutoryJurisdiction: string
  leadSupervisoryAuthority: {
    name: string
    acronym: string
    website: string
  }
}

export interface SubprocessorEntry {
  id: string
  name: string
  category: 'Hosting & Edge' | 'Database & Auth' | 'Payments & Finance' | 'Logistics & Couriers' | 'Communications'
  purpose: string
  region: string
  safeguard: string
}

export interface CookieInventoryItem {
  name: string
  provider: string
  category: 'Essential' | 'Functional' | 'Analytics'
  purpose: string
  duration: string
  basis: string
}

export interface LegalCategory {
  id: string
  slug: string
  title: string
  description: string
  iconName: 'Globe' | 'ShoppingBag' | 'ShieldCheck' | 'Cpu' | 'Zap' | 'Scale'
  policySlugs: string[]
}

export const LEGAL_CONFIG: LegalEntityConfig = {
  legalName: 'Peak Bikes',
  brandName: 'Peak Bikes',
  tradingStatement: 'Peak Bikes (Unit 2 Old Brick Works Lane, Chesterfield)',
  companyNumber: 'Pending owner verification',
  vatNumber: 'Pending owner verification',
  fcaStatement:
    'Any retail finance or Cycle to Work options are subject to provider confirmation and eligibility checks.',
  registeredOffice: {
    addressLines: ['Peak Bikes', 'Unit 2 Old Brick Works Lane'],
    city: 'Chesterfield',
    postcode: 'S41 7JD',
    country: 'United Kingdom',
  },
  dataProtectionOfficer: {
    title: 'Data Protection Lead',
    email: 'privacy@peakbikes.co.uk',
    postalAddress: 'Data Protection Lead, Peak Bikes, Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD',
  },
  customerSupportEmail: 'support@peakbikes.co.uk',
  statutoryJurisdiction: 'England and Wales',
  leadSupervisoryAuthority: {
    name: "Information Commissioner's Office",
    acronym: 'ICO',
    website: 'https://ico.org.uk',
  },
}

/** VAT is shown to customers only once a real VAT number has been entered above. */
export function isVatRegistered(): boolean {
  return /^(GB)?\s*\d{3}\s*\d{4}\s*\d{2}$/i.test(LEGAL_CONFIG.vatNumber.trim())
}

export const PUBLIC_SUBPROCESSOR_REGISTER: SubprocessorEntry[] = [
  {
    id: 'vercel',
    name: 'Vercel Inc.',
    category: 'Hosting & Edge',
    purpose: 'Next.js application hosting, edge CDN delivery, and TLS termination',
    region: 'London (lhr1) / EU & US Edge',
    safeguard: 'UK Addendum to EU SCCs & SOC 2 Type II',
  },
  {
    id: 'supabase',
    name: 'Supabase Inc.',
    category: 'Database & Auth',
    purpose: 'Product catalogue database, enquiry storage, and admin authentication',
    region: 'EU / UK Cloud Region',
    safeguard: 'UK Addendum to EU SCCs & ISO 27001 / SOC 2 Type II',
  },
  {
    id: 'stripe-paypal',
    name: 'Stripe / PayPal / Klarna',
    category: 'Payments & Finance',
    purpose: 'PCI-DSS Level 1 card processing, wallet checkout, and instalment settlement',
    region: 'UK / EEA',
    safeguard: 'UK GDPR Adequacy & PCI-DSS Level 1',
  },
  {
    id: 'novuna',
    name: 'Novuna Personal Finance',
    category: 'Payments & Finance',
    purpose: '0% APR retail finance underwriting and credit agreement administration',
    region: 'United Kingdom',
    safeguard: 'UK Domestic Processing (FCA Regulated)',
  },
  {
    id: 'couriers',
    name: 'DPD UK / DX Freight / Royal Mail',
    category: 'Logistics & Couriers',
    purpose: 'Tracked parcel dispatch and boxed whole-bike courier delivery',
    region: 'United Kingdom',
    safeguard: 'UK Domestic Processing',
  },
]

export const COOKIE_INVENTORY: CookieInventoryItem[] = [
  {
    name: 'pb-cart / pb-wishlist',
    provider: 'Peak Bikes (First-Party)',
    category: 'Essential',
    purpose: 'Preserves your shopping basket, selected frame sizes, and saved wishlist items',
    duration: 'Persistent (Local Storage)',
    basis: 'Strictly Necessary (PECR Reg 6(4))',
  },
  {
    name: 'pb-banner-dismissed',
    provider: 'Peak Bikes (First-Party)',
    category: 'Functional',
    purpose: 'Remembers if you dismissed the seasonal site-wide announcement banner',
    duration: 'Session',
    basis: 'Strictly Necessary (PECR Reg 6(4))',
  },
  {
    name: 'sb-*-auth-token',
    provider: 'Supabase (First-Party)',
    category: 'Essential',
    purpose: 'Maintains authenticated session integrity for protected admin/account routes',
    duration: 'Session / 7 days',
    basis: 'Strictly Necessary (PECR Reg 6(4))',
  },
  {
    name: '__stripe_mid / __stripe_sid',
    provider: 'Stripe',
    category: 'Essential',
    purpose: 'Fraud prevention and 3D Secure payment session verification at checkout',
    duration: '1 year / 30 mins',
    basis: 'Strictly Necessary (PECR Reg 6(4))',
  },
]

export const LEGAL_CATEGORIES: LegalCategory[] = [
  {
    id: 'using-peak-bikes',
    slug: 'using-peak-bikes',
    title: 'Using Peak Bikes',
    description:
      'Terms governing access to the Peak Bikes storefront, account security, acceptable use, and WCAG 2.2 AA digital accessibility.',
    iconName: 'Globe',
    policySlugs: ['terms-of-use', 'acceptable-use', 'accessibility'],
  },
  {
    id: 'ecommerce-orders',
    slug: 'ecommerce-orders',
    title: 'Ecommerce, Orders & Consumer Rights',
    description:
      'Conditions of sale, UK bike dispatch and workshop PDI, 30-day returns, manufacturer warranties, 0% finance, and Cycle to Work.',
    iconName: 'ShoppingBag',
    policySlugs: [
      'terms-of-sale',
      'shipping-delivery',
      'returns-refunds',
      'warranty-crash-replacement',
      'finance-cycle-to-work',
      'pricing-promotions',
    ],
  },
  {
    id: 'privacy-data',
    slug: 'privacy-data',
    title: 'Privacy & Data Protection',
    description:
      'UK GDPR customer privacy notice, cookie inventory, data protection governance, data subject rights, subprocessors, and PCI-DSS security.',
    iconName: 'ShieldCheck',
    policySlugs: [
      'privacy',
      'cookies',
      'data-protection',
      'data-rights',
      'subprocessors',
      'security',
    ],
  },
  {
    id: 'ai-technology',
    slug: 'ai-technology',
    title: 'Artificial Intelligence & Automation',
    description:
      'Transparency on AI-assisted bike sizing, search ranking, automated order fraud screening, and human-in-the-loop oversight.',
    iconName: 'Cpu',
    policySlugs: ['ai', 'disclosures'],
  },
  {
    id: 'safety-ebike',
    slug: 'safety-ebike',
    title: 'Workshop, Safety & E-Bike Compliance',
    description:
      'E-MTB lithium-ion battery safety and transport, WEEE electrical & battery recycling, and product safety recall procedures.',
    iconName: 'Zap',
    policySlugs: ['ebike-battery-safety', 'weee-recycling', 'product-recalls'],
  },
  {
    id: 'governance-ethics',
    slug: 'governance-ethics',
    title: 'Governance, Ethics & Complaints',
    description:
      'Formal customer complaints and ADR dispute resolution, Modern Slavery transparency, anti-bribery, and verified rider reviews.',
    iconName: 'Scale',
    policySlugs: ['complaints', 'modern-slavery', 'anti-bribery', 'reviews-community'],
  },
]
