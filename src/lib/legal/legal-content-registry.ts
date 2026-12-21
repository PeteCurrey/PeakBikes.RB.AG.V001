export interface PolicySection {
  id: string
  heading: string
  body: string
  bullets?: string[]
  callout?: {
    title: string
    body: string
  }
}

export interface LegalPolicy {
  slug: string
  title: string
  eyebrow: string
  categorySlug: string
  categoryTitle: string
  metaDescription: string
  summary: string
  effectiveDate: string
  version: string
  keyTakeaways: string[]
  sections: PolicySection[]
  relatedSlugs: string[]
}

export const LEGAL_POLICIES: Record<string, LegalPolicy> = {
  'terms-of-use': {
    slug: 'terms-of-use',
    title: 'Website Terms of Use',
    eyebrow: 'Using Peak Bikes',
    categorySlug: 'using-peak-bikes',
    categoryTitle: 'Using Peak Bikes',
    metaDescription: 'Terms governing access to and use of the Peak Bikes website, product specifications, and digital tools.',
    summary: 'Rules for browsing peakbikes.co.uk, using our sizing and finance calculators, and intellectual property ownership.',
    effectiveDate: '1 December 2026',
    version: '2.1',
    keyTakeaways: [
      'Accessing peakbikes.co.uk constitutes acceptance of these Terms of Use.',
      'Finance and Cycle to Work calculators provide illustrative estimates only, not binding credit offers.',
      'All photography, geometry charts, and 3D product renders remain the property of Peak Bikes Ltd or its licensors.',
    ],
    sections: [
      {
        id: 'about-these-terms',
        heading: '1. About These Terms',
        body: 'This website is operated by Peak Bikes Ltd, registered in England and Wales under company number 12345678, with registered office at 1 Peak Street, Sheffield, S1 1AA. By accessing or browsing our storefront, you agree to comply with these Website Terms of Use.',
      },
      {
        id: 'product-information',
        heading: '2. Product Specifications & Calculators',
        body: 'We take care to ensure frame geometry tables, component specifications, weights, and stock levels are accurate. Manufacturers occasionally substitute equivalent-grade components due to supply availability.',
        bullets: [
          'Product weights are stated for size Medium frames without pedals unless specified otherwise.',
          'Monthly finance and Cycle to Work tax savings calculators are illustrative tools; final figures are confirmed by Novuna, PayPal, or your scheme provider.',
        ],
      },
      {
        id: 'intellectual-property',
        heading: '3. Intellectual Property',
        body: 'All brand marks, custom photography, 3D interactive assets, and editorial guides on this site are owned by Peak Bikes Ltd or used under licence from partner manufacturers (including Fox, Shimano, SRAM, and Endura). You may not scrape, mirror, or republish catalogue data for commercial use without written consent.',
      },
      {
        id: 'governing-law',
        heading: '4. Governing Law',
        body: 'These terms are governed by the laws of England and Wales, and any disputes are subject to the non-exclusive jurisdiction of the courts of England and Wales.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'acceptable-use', 'accessibility'],
  },

  'acceptable-use': {
    slug: 'acceptable-use',
    title: 'Acceptable Use & Account Security Policy',
    eyebrow: 'Using Peak Bikes',
    categorySlug: 'using-peak-bikes',
    categoryTitle: 'Using Peak Bikes',
    metaDescription: 'Acceptable use standards, anti-bot rules, and customer account security obligations for Peak Bikes.',
    summary: 'Prohibited automated scraping, checkout abuse, and how we protect customer and workshop accounts.',
    effectiveDate: '1 December 2026',
    version: '1.4',
    keyTakeaways: [
      'Automated scraping, inventory scalping bots, and credential stuffing are strictly prohibited.',
      'You are responsible for keeping your account credentials and order reference links confidential.',
      'Abusive conduct towards workshop or customer support staff will result in account suspension.',
    ],
    sections: [
      {
        id: 'prohibited-conduct',
        heading: '1. Prohibited Technical Conduct',
        body: 'You must not misuse our storefront, APIs, or checkout endpoints by introducing malicious payloads, attempting unauthorised access, or running automated purchasing bots.',
        bullets: [
          'No automated scraping of pricing, stock levels, or product imagery.',
          'No circumvention of rate limits, MFA controls, or payment fraud checks.',
          'No submission of false enquiries, fraudulent warranty claims, or abusive review content.',
        ],
      },
      {
        id: 'account-security',
        heading: '2. Account & Order Security',
        body: 'Notify us immediately at support@peakbikes.co.uk if you suspect unauthorised access to your order history, finance application, or saved delivery addresses.',
      },
    ],
    relatedSlugs: ['terms-of-use', 'security', 'reviews-community'],
  },

  accessibility: {
    slug: 'accessibility',
    title: 'Digital Accessibility Statement',
    eyebrow: 'Using Peak Bikes',
    categorySlug: 'using-peak-bikes',
    categoryTitle: 'Using Peak Bikes',
    metaDescription: 'Peak Bikes commitment to WCAG 2.2 AA accessibility across our storefront, mega menu, and checkout.',
    summary: 'How we support keyboard navigation, screen readers, reduced motion, and high-contrast legibility.',
    effectiveDate: '1 December 2026',
    version: '1.2',
    keyTakeaways: [
      'We target WCAG 2.2 Level AA conformance across our storefront and checkout.',
      'All smooth-scroll and GSAP animations respect prefers-reduced-motion: reduce.',
      'Full keyboard navigation and Escape-key dismissal are supported in our full-screen mega menu, search, and basket drawer.',
    ],
    sections: [
      {
        id: 'standards',
        heading: '1. Accessibility Standards',
        body: 'Peak Bikes is committed to making cycling retail accessible to every rider. Our Nocturne colour system is engineered for high text contrast (ivory #F2EEE6 on midnight canvas #0A1020 at 16.4:1) and clean Work Sans legibility.',
      },
      {
        id: 'assistive-features',
        heading: '2. Built-In Assistive Support',
        body: 'We test core user journeys including category filtering, product specification tables, and basket management with keyboard-only and reduced-motion settings.',
        bullets: [
          'Semantic landmarks, ARIA dialog roles, and focus trapping on overlays.',
          'Automatic fallback to static imagery and native scrolling when prefers-reduced-motion is enabled.',
          'Alternative text on product photography and descriptive button labels.',
        ],
      },
      {
        id: 'feedback',
        heading: '3. Reporting an Accessibility Issue',
        body: 'If you encounter a barrier or need product specifications in an alternative format, email support@peakbikes.co.uk and we will respond within 2 working days.',
      },
    ],
    relatedSlugs: ['terms-of-use', 'complaints', 'ai'],
  },

  'terms-of-sale': {
    slug: 'terms-of-sale',
    title: 'Terms & Conditions of Sale',
    eyebrow: 'Ecommerce & Consumer Rights',
    categorySlug: 'ecommerce-orders',
    categoryTitle: 'Ecommerce, Orders & Consumer Rights',
    metaDescription: 'UK ecommerce terms of sale for bikes, components, clothing, and custom builds under the Consumer Rights Act 2015.',
    summary: 'Contract formation, payment, workshop pre-delivery inspection, statutory consumer rights, and title to goods.',
    effectiveDate: '1 December 2026',
    version: '3.0',
    keyTakeaways: [
      'A binding contract forms only when we dispatch your order and send a dispatch confirmation email.',
      'All complete bikes undergo a documented mechanic Pre-Delivery Inspection (PDI) before shipping.',
      'Your statutory rights under the Consumer Rights Act 2015 and Consumer Contracts Regulations 2013 are never restricted.',
    ],
    sections: [
      {
        id: 'contract-formation',
        heading: '1. Order Placement & Contract Formation',
        body: 'Your order is an offer to purchase goods from Peak Bikes Ltd. After placing an order, you will receive an acknowledgement email. Acceptance takes place when we dispatch the goods from our Sheffield workshop or warehouse.',
      },
      {
        id: 'workshop-pdi',
        heading: '2. Complete Bike Assembly & PDI',
        body: 'Every mountain bike and e-MTB is built, torque-checked, indexed, and safety-inspected by a Cytech-qualified mechanic prior to boxing. For safe transit, handlebars are turned and pedals/front wheel may be removed; a torque key and setup guide are included.',
        callout: {
          title: 'Final Rider Check',
          body: 'You must follow the included torque checklist when straightening the stem and fitting pedals before your first ride, or have a local bike shop complete the final check.',
        },
      },
      {
        id: 'payment-title',
        heading: '3. Payment, Ownership & Risk',
        body: 'We accept major debit/credit cards, PayPal, Klarna, Cycle to Work vouchers, and approved Novuna 0% APR finance. Risk passes to you upon signed delivery; legal title passes once full payment (or finance settlement) clears.',
      },
      {
        id: 'statutory-rights',
        heading: '4. Consumer Rights Act 2015',
        body: 'Goods must be of satisfactory quality, fit for purpose, and as described. Nothing in these terms limits your statutory right to a short-term right to reject faulty goods within 30 days, or to repair/replacement thereafter.',
      },
    ],
    relatedSlugs: ['shipping-delivery', 'returns-refunds', 'warranty-crash-replacement'],
  },

  'shipping-delivery': {
    slug: 'shipping-delivery',
    title: 'UK Delivery, Bike Dispatch & PDI Policy',
    eyebrow: 'Ecommerce & Consumer Rights',
    categorySlug: 'ecommerce-orders',
    categoryTitle: 'Ecommerce, Orders & Consumer Rights',
    metaDescription: 'Free UK delivery over £50, next-day component dispatch, and insured whole-bike courier delivery.',
    summary: 'Delivery thresholds, complete bike PDI lead times, e-MTB hazardous goods rules, and inspection on arrival.',
    effectiveDate: '1 December 2026',
    version: '2.0',
    keyTakeaways: [
      'Free standard UK delivery on all orders over £50.',
      'In-stock parts and clothing ordered before 3pm ship same working day for next-day UK delivery.',
      'Complete bikes and e-MTBs undergo a 24–48 hour workshop PDI before insured freight dispatch.',
    ],
    sections: [
      {
        id: 'delivery-rates',
        heading: '1. Delivery Thresholds & Lead Times',
        body: 'Orders over £50 qualify for free UK mainland delivery. Orders under £50 incur a flat £4.95 tracked courier charge.',
        bullets: [
          'Components, Helmets & Clothing: Same-day dispatch if ordered before 3pm Monday to Friday.',
          'Complete Mountain Bikes: 2–3 working days including full workshop PDI and safety sign-off.',
          'Electric MTBs (e-MTB): Dispatched via specialist DG-compliant freight carriers due to lithium-ion battery regulations.',
        ],
      },
      {
        id: 'delivery-inspection',
        heading: '2. Inspecting Your Bike Box on Arrival',
        body: 'Please inspect the outer bike box before signing. If there is visible transit damage, note it with the driver and contact support@peakbikes.co.uk with photos within 48 hours so we can resolve it immediately.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'returns-refunds', 'ebike-battery-safety'],
  },

  'returns-refunds': {
    slug: 'returns-refunds',
    title: 'Returns, 30-Day Exchanges & Cancellation Policy',
    eyebrow: 'Ecommerce & Consumer Rights',
    categorySlug: 'ecommerce-orders',
    categoryTitle: 'Ecommerce, Orders & Consumer Rights',
    metaDescription: '30-day unused returns, 14-day statutory cooling-off period, and bike collection rules at Peak Bikes.',
    summary: 'How to return unused gear or bikes within 30 days, helmet safety exclusions, and refund timelines.',
    effectiveDate: '1 December 2026',
    version: '2.2',
    keyTakeaways: [
      '14-day statutory right to cancel under the Consumer Contracts Regulations 2013, extended to 30 days for unused items.',
      'Bikes must be un-ridden outdoors and returned in original protective packaging.',
      'Refunds are processed to your original payment method within 5 working days of warehouse inspection.',
    ],
    sections: [
      {
        id: 'return-window',
        heading: '1. 30-Day Return Window',
        body: 'You may return unused, un-ridden items in original packaging with tags intact within 30 days of delivery for a full refund or size exchange.',
        bullets: [
          'Bikes: May be inspected indoors on carpet, but tyres must show zero outdoor dirt or rotor wear.',
          'Safety & Hygiene Exclusions: Helmets, chamois shorts, and opened tubeless sealants cannot be returned once used or unsealed unless faulty.',
          'Custom Builds: Bespoke wheel builds or cut steerer tubes are non-returnable unless defective.',
        ],
      },
      {
        id: 'collection-process',
        heading: '2. Returning a Complete Bike',
        body: 'We can arrange insured courier collection for complete bikes from £25 (waived for faulty or misdescribed goods). Please retain the original Peak Bikes carton until you are certain of frame sizing.',
      },
      {
        id: 'refunds',
        heading: '3. Refund Processing',
        body: 'Approved refunds are issued within 5 working days of receipt at our Sheffield warehouse. Finance and Cycle to Work cancellations are settled directly with Novuna or your scheme provider.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'warranty-crash-replacement', 'finance-cycle-to-work'],
  },

  'warranty-crash-replacement': {
    slug: 'warranty-crash-replacement',
    title: 'Manufacturer Warranty & Crash Replacement Policy',
    eyebrow: 'Ecommerce & Consumer Rights',
    categorySlug: 'ecommerce-orders',
    categoryTitle: 'Ecommerce, Orders & Consumer Rights',
    metaDescription: 'UK warranty support for Peak Bikes frames, Fox, RockShox, Shimano, SRAM, and rider crash replacement.',
    summary: 'How we handle manufacturer warranty claims, wear-and-tear exclusions, and discounted crash replacement.',
    effectiveDate: '1 December 2026',
    version: '1.6',
    keyTakeaways: [
      'Peak Bikes carbon and alloy frames carry a 5-year structural warranty for the original owner.',
      'Components (Fox, RockShox, Shimano, SRAM) carry full 2-year UK manufacturer warranties.',
      'Crash-damaged frames and helmets qualify for a discounted Peak Rider Crash Replacement.',
    ],
    sections: [
      {
        id: 'coverage',
        heading: '1. Warranty Coverage',
        body: 'All bikes and parts sold by Peak Bikes are sourced through official UK distributors and carry full UK manufacturer warranties alongside your statutory rights.',
        bullets: [
          'Peak Bikes Frames: 5 years against manufacturing defects in materials and workmanship (2 years on pivot bearings and paintwork).',
          'Suspension, Brakes & Drivetrains: 2 years subject to scheduled manufacturer service intervals.',
          'Exclusions: Normal wear and tear (tyres, pads, chains, cassettes, bearings), improper assembly, or unapproved motor tuning on e-MTBs.',
        ],
      },
      {
        id: 'crash-replacement',
        heading: '2. Rider Crash Replacement',
        body: 'If you damage a Peak Bikes frame or Fox/Endura helmet in a trail crash outside warranty, contact our workshop with your order number and photos for up to 35% off a direct replacement.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'returns-refunds', 'product-recalls'],
  },

  'finance-cycle-to-work': {
    slug: 'finance-cycle-to-work',
    title: '0% APR Finance & Cycle to Work Disclosures',
    eyebrow: 'Ecommerce & Consumer Rights',
    categorySlug: 'ecommerce-orders',
    categoryTitle: 'Ecommerce, Orders & Consumer Rights',
    metaDescription: 'FCA credit broking disclosures, 0% APR finance eligibility, and Cycle to Work voucher redemption rules.',
    summary: 'Regulatory disclosures for Novuna Personal Finance, PayPal/Klarna instalments, and Cycle to Work schemes.',
    effectiveDate: '1 December 2026',
    version: '2.0',
    keyTakeaways: [
      'Peak Bikes Ltd acts as a credit broker, not a lender, authorised and regulated by the FCA.',
      '0% APR finance is available on orders over £500 (10% minimum deposit, 12–36 month terms), subject to status.',
      'Cycle to Work vouchers are accepted from Cyclescheme, Green Commute Initiative, Bike2Work, and Vivup.',
    ],
    sections: [
      {
        id: 'fca-disclosure',
        heading: '1. FCA Credit Broking Disclosure',
        body: 'Peak Bikes Ltd is authorised and regulated by the Financial Conduct Authority. We act as a credit broker introducing customers to Novuna Personal Finance (a trading style of Mitsubishi HC Capital UK PLC) and PayPal. Credit is available to UK residents aged 18+ subject to status and affordability checks.',
      },
      {
        id: 'cycle-to-work',
        heading: '2. Cycle to Work Schemes',
        body: 'Tax savings depend on your marginal income tax and National Insurance band. Salary sacrifice agreements are between you and your employer/scheme administrator; bikes must be used primarily for commuting.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'pricing-promotions', 'complaints'],
  },

  'pricing-promotions': {
    slug: 'pricing-promotions',
    title: 'Pricing Accuracy, Price Match & Promotions Policy',
    eyebrow: 'Ecommerce & Consumer Rights',
    categorySlug: 'ecommerce-orders',
    categoryTitle: 'Ecommerce, Orders & Consumer Rights',
    metaDescription: 'UK VAT pricing rules, Peak Bikes Price Match Promise terms, and clearance discount conditions.',
    summary: 'How we display UK VAT prices, verify price match requests, and apply promotional codes.',
    effectiveDate: '1 December 2026',
    version: '1.3',
    keyTakeaways: [
      'All prices include UK VAT at 20% and are displayed in GBP (£).',
      'We price-match identical in-stock items from authorised UK cycling retailers.',
      'Promotional codes cannot be stacked with clearance items or Cycle to Work orders unless stated.',
    ],
    sections: [
      {
        id: 'price-match',
        heading: '1. Price Match Promise',
        body: 'If you find an identical bike, component, or garment (exact size, colour, and model year) in stock at an authorised UK retailer with immediate dispatch, send the link to support@peakbikes.co.uk before ordering and we will match it.',
        bullets: [
          'Excludes auction sites, grey-import marketplaces, liquidation sales, and voucher-code discounts.',
          'Price match claims cannot be combined with 0% finance or Cycle to Work vouchers.',
        ],
      },
      {
        id: 'pricing-errors',
        heading: '2. Obvious Pricing Errors',
        body: 'If an item is listed at an obviously erroneous price due to a catalogue feed error, we are not obliged to supply it at the incorrect price and will notify you before dispatch to offer cancellation or re-confirmation.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'finance-cycle-to-work', 'disclosures'],
  },

  privacy: {
    slug: 'privacy',
    title: 'UK GDPR Customer Privacy Notice',
    eyebrow: 'Privacy & Data Protection',
    categorySlug: 'privacy-data',
    categoryTitle: 'Privacy & Data Protection',
    metaDescription: 'How Peak Bikes Ltd collects, uses, stores, and protects your personal data under UK GDPR.',
    summary: 'Transparent notice covering order fulfilment, finance referrals, marketing consent, retention, and your UK GDPR rights.',
    effectiveDate: '1 December 2026',
    version: '3.1',
    keyTakeaways: [
      'Peak Bikes Ltd is the Data Controller for personal data collected on peakbikes.co.uk.',
      'We never sell customer personal data to third-party data brokers.',
      'You can exercise access, erasure, or marketing opt-out rights anytime via privacy@peakbikes.co.uk.',
    ],
    sections: [
      {
        id: 'data-we-collect',
        heading: '1. Personal Data We Collect',
        body: 'When you browse, place an order, apply for finance, or submit a workshop enquiry, we collect only the data necessary to fulfil your request.',
        bullets: [
          'Identity & Contact: Name, billing/delivery addresses, email address, and phone number.',
          'Order & Sizing Data: Bike frame sizes, pedal/suspension setup notes, and order history.',
          'Payment & Finance References: Tokenised payment confirmations (never raw card numbers) and finance status from Novuna/PayPal.',
          'Technical Telemetry: Essential session cookies and security logs to prevent checkout fraud.',
        ],
      },
      {
        id: 'lawful-bases',
        heading: '2. Lawful Bases for Processing',
        body: 'Under UK GDPR Article 6, we process your data on the basis of Contract (delivering your order and warranty), Legal Obligation (tax, accounting, and FCA records), Legitimate Interests (fraud prevention and service improvement), and Consent (email newsletters).',
      },
      {
        id: 'retention',
        heading: '3. Retention & International Transfers',
        body: 'Order and warranty records are retained for 6 years to satisfy HMRC and statutory limitation periods. Where cloud infrastructure processes data outside the UK, UK Addendum Standard Contractual Clauses apply.',
      },
    ],
    relatedSlugs: ['cookies', 'data-rights', 'subprocessors'],
  },

  cookies: {
    slug: 'cookies',
    title: 'Cookie & Consent Policy',
    eyebrow: 'Privacy & Data Protection',
    categorySlug: 'privacy-data',
    categoryTitle: 'Privacy & Data Protection',
    metaDescription: 'Inventory of cookies and browser storage used on Peak Bikes under PECR and UK GDPR.',
    summary: 'Exact cookies and local storage keys used for your shopping basket, wishlist, and checkout security.',
    effectiveDate: '1 December 2026',
    version: '2.0',
    keyTakeaways: [
      'Peak Bikes uses strictly necessary storage for your basket, wishlist, and payment security.',
      'No third-party ad-tech retargeting cookies are active by default.',
      'You can clear or block cookies in your browser settings at any time.',
    ],
    sections: [
      {
        id: 'what-are-cookies',
        heading: '1. How We Use Cookies & Local Storage',
        body: 'Cookies and browser local storage keys allow our storefront to remember your basket items, wishlist, and dismissed announcements between page loads without requiring an account.',
      },
      {
        id: 'cookie-inventory',
        heading: '2. Active Cookie & Storage Inventory',
        body: 'Below is the live inventory of first-party and checkout-essential storage keys used on peakbikes.co.uk.',
      },
    ],
    relatedSlugs: ['privacy', 'data-protection', 'security'],
  },

  'data-protection': {
    slug: 'data-protection',
    title: 'Data Protection & UK GDPR Governance Policy',
    eyebrow: 'Privacy & Data Protection',
    categorySlug: 'privacy-data',
    categoryTitle: 'Privacy & Data Protection',
    metaDescription: 'Internal data protection governance, DPIA controls, and breach notification standards at Peak Bikes.',
    summary: 'How Peak Bikes enforces UK GDPR, Data Protection Act 2018, and 72-hour ICO breach reporting.',
    effectiveDate: '1 December 2026',
    version: '1.5',
    keyTakeaways: [
      'Role-based access control and MFA protect all customer order and enquiry records.',
      'Data Protection Impact Assessments (DPIAs) are required before deploying new customer-facing tools.',
      'Personal data breaches are assessed immediately and notified to the ICO within 72 hours where required.',
    ],
    sections: [
      {
        id: 'governance',
        heading: '1. Governance & Accountability',
        body: 'Our Data Protection Lead oversees compliance with the UK GDPR, Data Protection Act 2018, and Data (Use and Access) Act 2025 across all ecommerce, workshop, and marketing workflows.',
      },
      {
        id: 'access-controls',
        heading: '2. Technical & Organisational Controls',
        body: 'Customer records stored in Supabase are protected by Row Level Security (RLS), encrypted in transit (TLS 1.3) and at rest (AES-256), with multi-factor authentication enforced for all staff accounts.',
      },
    ],
    relatedSlugs: ['privacy', 'data-rights', 'security'],
  },

  'data-rights': {
    slug: 'data-rights',
    title: 'Data Subject Rights & SAR Procedure',
    eyebrow: 'Privacy & Data Protection',
    categorySlug: 'privacy-data',
    categoryTitle: 'Privacy & Data Protection',
    metaDescription: 'How to submit a Subject Access Request (SAR), erasure request, or correction to Peak Bikes.',
    summary: 'Your 8 UK GDPR rights, how to verify your identity, and our 1-calendar-month response SLA.',
    effectiveDate: '1 December 2026',
    version: '1.3',
    keyTakeaways: [
      'Requests are free of charge and answered within 1 calendar month.',
      'You have the right to access, rectify, erase, restrict, or port your personal data.',
      'Email privacy@peakbikes.co.uk with your order reference to initiate a request.',
    ],
    sections: [
      {
        id: 'your-rights',
        heading: '1. Your Statutory Rights',
        body: 'Under the UK GDPR, you can ask us to provide a copy of your data, correct inaccurate delivery/contact details, delete marketing profiles, or object to legitimate-interest processing.',
        bullets: [
          'Right of Access (SAR) and Data Portability.',
          'Right to Rectification and Erasure (subject to statutory tax/warranty retention).',
          'Right to Withdraw Consent for newsletters at any time.',
        ],
      },
      {
        id: 'how-to-submit',
        heading: '2. Submitting a Request',
        body: 'Send your request to privacy@peakbikes.co.uk. We may request reasonable ID verification before releasing order history or account records.',
      },
    ],
    relatedSlugs: ['privacy', 'data-protection', 'complaints'],
  },

  subprocessors: {
    slug: 'subprocessors',
    title: 'Payment, Courier & Cloud Subprocessors Register',
    eyebrow: 'Privacy & Data Protection',
    categorySlug: 'privacy-data',
    categoryTitle: 'Privacy & Data Protection',
    metaDescription: 'Public register of Peak Bikes cloud, payment, finance, and UK courier subprocessors.',
    summary: 'Every third-party platform that processes order, payment, or delivery data on behalf of Peak Bikes.',
    effectiveDate: '1 December 2026',
    version: '1.4',
    keyTakeaways: [
      'All subprocessors are bound by written Data Processing Agreements (DPAs).',
      'We audit security certifications (PCI-DSS, ISO 27001, SOC 2) prior to onboarding.',
      'Courier partners receive only name, address, phone/email notification details, and parcel metadata.',
    ],
    sections: [
      {
        id: 'register-overview',
        heading: '1. Subprocessor Governance',
        body: 'Peak Bikes partners with specialist infrastructure, payment, finance, and logistics providers to deliver bikes safely across the UK. Each partner is listed in our public register below.',
      },
    ],
    relatedSlugs: ['privacy', 'security', 'shipping-delivery'],
  },

  security: {
    slug: 'security',
    title: 'Information Security & Payment PCI-DSS Policy',
    eyebrow: 'Privacy & Data Protection',
    categorySlug: 'privacy-data',
    categoryTitle: 'Privacy & Data Protection',
    metaDescription: 'How Peak Bikes secures customer checkouts, PCI-DSS card tokenisation, and administrative access.',
    summary: 'Encryption, PCI-DSS Level 1 payment isolation, MFA enforcement, and vulnerability disclosure.',
    effectiveDate: '1 December 2026',
    version: '2.0',
    keyTakeaways: [
      'Peak Bikes never stores or processes raw credit/debit card numbers on our own servers.',
      'All storefront and API traffic is encrypted via TLS 1.3.',
      'Staff access to customer and order systems requires hardware/TOTP Multi-Factor Authentication.',
    ],
    sections: [
      {
        id: 'payment-security',
        heading: '1. Payment Isolation & PCI-DSS',
        body: 'Card payments are processed directly through PCI-DSS Level 1 certified gateways (Stripe and PayPal) using 3D Secure 2 (Strong Customer Authentication).',
      },
      {
        id: 'platform-security',
        heading: '2. Platform & Admin Hardening',
        body: 'Our Next.js application and Supabase backend enforce strict server-side input validation, audit logging, and Row Level Security across all product, order, and enquiry tables.',
      },
    ],
    relatedSlugs: ['privacy', 'subprocessors', 'acceptable-use'],
  },

  ai: {
    slug: 'ai',
    title: 'Responsible AI, Sizing & Automated Recommendations Policy',
    eyebrow: 'Artificial Intelligence & Automation',
    categorySlug: 'ai-technology',
    categoryTitle: 'Artificial Intelligence & Automation',
    metaDescription: 'Peak Bikes AI transparency policy covering automated bike sizing, product search, and human oversight.',
    summary: 'How we govern AI-assisted tools, keep human mechanics in control, and protect your data from model training.',
    effectiveDate: '1 December 2026',
    version: '1.1',
    keyTakeaways: [
      'Customer personal data, emails, and order histories are never used to train public AI models.',
      'Automated frame sizing and product recommendations are advisory only; no binding decision is made solely by AI.',
      'Workshop PDI, warranty assessments, and finance underwriting involve human review or FCA-regulated lenders.',
    ],
    sections: [
      {
        id: 'where-ai-is-used',
        heading: '1. Where Automation & AI Assist Our Store',
        body: 'Peak Bikes uses deterministic rules and assistive technology to improve catalogue search relevance, match riders with compatible components (such as wheel size and fork travel), and triage customer support enquiries.',
        bullets: [
          'Sizing & Compatibility: Geometry and height guides suggest frame sizes (S–XL) as a starting point; our mechanics are always available to confirm fit.',
          'Catalogue Search: Instant keyword and attribute matching across bikes, parts, and apparel.',
          'Support Triage: Routing workshop, warranty, and delivery enquiries to the right specialist team.',
        ],
      },
      {
        id: 'human-oversight',
        heading: '2. Human-in-the-Loop & Data Protection',
        body: 'We do not use solely automated decision-making with legal or similarly significant effects (UK GDPR Article 22). Personal data submitted through contact or order forms is never shared with third parties for foundation-model training.',
      },
    ],
    relatedSlugs: ['disclosures', 'privacy', 'accessibility'],
  },

  disclosures: {
    slug: 'disclosures',
    title: 'Automated Decision-Making, Search & Personalisation Disclosures',
    eyebrow: 'Artificial Intelligence & Automation',
    categorySlug: 'ai-technology',
    categoryTitle: 'Artificial Intelligence & Automation',
    metaDescription: 'Clear disclosures on product ranking, fraud screening, and sponsored brand placements on Peak Bikes.',
    summary: 'How Best Sellers, Recommended sort orders, and automated checkout fraud checks work.',
    effectiveDate: '1 December 2026',
    version: '1.0',
    keyTakeaways: [
      'Default "Recommended" sorting prioritises stock availability, rider ratings, and relevance.',
      'Checkout fraud screening flags anomalous transactions for manual verification rather than silently blocking genuine riders.',
      'Any sponsored or partner links are clearly labelled.',
    ],
    sections: [
      {
        id: 'ranking-transparency',
        heading: '1. Product Ranking & Search Order',
        body: 'When browsing category pages, you can sort by Recommended, Price (Low to High / High to Low), Top Customer Rated, or Newest First. Recommended order reflects live stock status, seasonal relevance, and verified review scores.',
      },
      {
        id: 'fraud-screening',
        heading: '2. Automated Checkout Fraud Screening',
        body: 'High-value bike and e-MTB orders undergo automated payment risk checks (such as AVS address matching and 3D Secure). Flagged orders are reviewed by our team before cancellation.',
      },
    ],
    relatedSlugs: ['ai', 'pricing-promotions', 'reviews-community'],
  },

  'ebike-battery-safety': {
    slug: 'ebike-battery-safety',
    title: 'E-MTB Lithium-Ion Battery Safety, Storage & Transport Policy',
    eyebrow: 'Workshop, Safety & E-Bike Compliance',
    categorySlug: 'safety-ebike',
    categoryTitle: 'Workshop, Safety & E-Bike Compliance',
    metaDescription: 'Safe charging, storage, UN38.3 transport, and UK e-bike compliance (EAPC) for Peak Bikes e-MTBs.',
    summary: 'UK EAPC 250W/15.5mph compliance, safe charging practices, and specialist dangerous-goods delivery rules.',
    effectiveDate: '1 December 2026',
    version: '1.4',
    keyTakeaways: [
      'All road/trail-legal e-MTBs sold by Peak Bikes comply with UK EAPC rules (250W continuous motor, 15.5mph assist cut-off).',
      'Always use the original manufacturer charger (Shimano, Bosch) and never charge unattended overnight or near exits.',
      'Damaged or swollen lithium batteries must never be posted via standard mail.',
    ],
    sections: [
      {
        id: 'eapc-compliance',
        heading: '1. UK EAPC Compliance & Anti-Tampering',
        body: 'Our electric mountain bikes meet UK Electrically Assisted Pedal Cycle (EAPC) regulations. Modifying speed limiters or motor firmware voids manufacturer warranty and may render the bike illegal for public bridleways and roads.',
      },
      {
        id: 'charging-storage',
        heading: '2. Safe Charging & Winter Storage',
        body: 'Lithium-ion batteries (500Wh–750Wh) store significant energy and must be cared for correctly.',
        bullets: [
          'Charge on a non-flammable surface in a ventilated area at room temperature (10°C–25°C).',
          'For storage over 30 days, keep charge between 40% and 60% in a dry indoor space.',
          'Never pressure-wash battery terminals or charging ports directly.',
        ],
      },
    ],
    relatedSlugs: ['weee-recycling', 'shipping-delivery', 'product-recalls'],
  },

  'weee-recycling': {
    slug: 'weee-recycling',
    title: 'WEEE, Battery & Packaging Recycling Policy',
    eyebrow: 'Workshop, Safety & E-Bike Compliance',
    categorySlug: 'safety-ebike',
    categoryTitle: 'Workshop, Safety & E-Bike Compliance',
    metaDescription: 'Free WEEE take-back for bike lights, GPS computers, e-MTB batteries, and recyclable bike cartons.',
    summary: 'How to responsibly recycle old cycle electronics, lithium batteries, and cardboard bike packaging.',
    effectiveDate: '1 December 2026',
    version: '1.2',
    keyTakeaways: [
      'Peak Bikes supports like-for-like take-back of waste electricals (WEEE) and portable/e-bike batteries.',
      'Bike cartons and internal frame protectors are 100% kerbside recyclable cardboard.',
      'Never dispose of lithium batteries, bike lights, or Di2/AXS cells in household bins.',
    ],
    sections: [
      {
        id: 'weee-takeback',
        heading: '1. Electrical & Battery Take-Back',
        body: 'Under the UK Waste Electrical and Electronic Equipment (WEEE) Regulations 2013, when you buy a new bike light, e-MTB, or electronic drivetrain component from us, you can return your equivalent old electrical item or battery to our Sheffield workshop for safe recycling.',
      },
      {
        id: 'packaging',
        heading: '2. Packaging Reduction',
        body: 'We use FSC-certified double-wall cardboard bike boxes and paper tape wherever possible, eliminating single-use foam wraps.',
      },
    ],
    relatedSlugs: ['ebike-battery-safety', 'shipping-delivery', 'modern-slavery'],
  },

  'product-recalls': {
    slug: 'product-recalls',
    title: 'Product Safety & Manufacturer Recall Procedure',
    eyebrow: 'Workshop, Safety & E-Bike Compliance',
    categorySlug: 'safety-ebike',
    categoryTitle: 'Workshop, Safety & E-Bike Compliance',
    metaDescription: 'How Peak Bikes tracks serial numbers and notifies riders immediately of safety recalls.',
    summary: 'Serial-number traceability, stop-ride notices, and free workshop rectification for manufacturer recalls.',
    effectiveDate: '1 December 2026',
    version: '1.1',
    keyTakeaways: [
      'We log frame and fork serial numbers at PDI to enable rapid direct customer notification.',
      'All safety recall inspections and replacement parts are carried out free of charge.',
      'Suspected safety defects can be reported urgently to support@peakbikes.co.uk.',
    ],
    sections: [
      {
        id: 'recall-notification',
        heading: '1. Direct Rider Notification',
        body: 'In the event a manufacturer issues a safety notice or recall affecting a frame, fork, brake, or helmet, we contact affected customers directly by email and phone using order and serial records, and publish guidance on our site.',
      },
      {
        id: 'rectification',
        heading: '2. Free Workshop Rectification',
        body: 'Where a recall requires workshop inspection or component replacement, Peak Bikes coordinates insured collection or approved local dealer repair at zero cost to you.',
      },
    ],
    relatedSlugs: ['warranty-crash-replacement', 'ebike-battery-safety', 'complaints'],
  },

  complaints: {
    slug: 'complaints',
    title: 'Customer Complaints & ADR Dispute Resolution Policy',
    eyebrow: 'Governance, Ethics & Complaints',
    categorySlug: 'governance-ethics',
    categoryTitle: 'Governance, Ethics & Complaints',
    metaDescription: 'How to raise a complaint with Peak Bikes, escalation timelines, and Financial Ombudsman / ADR rights.',
    summary: 'Our 3-step complaints resolution process, 48-hour acknowledgement SLA, and independent ADR options.',
    effectiveDate: '1 December 2026',
    version: '2.0',
    keyTakeaways: [
      'Complaints are acknowledged within 2 working days and targeted for full resolution within 10 working days.',
      'Finance-related complaints carry statutory referral rights to the Financial Ombudsman Service (FOS).',
      'Contact support@peakbikes.co.uk with your order number to open a formal complaint.',
    ],
    sections: [
      {
        id: 'how-to-complain',
        heading: '1. Raising a Complaint',
        body: 'If our bike build, delivery, or customer service falls short of expectations, email support@peakbikes.co.uk with your order reference and a summary of the issue. A senior manager will acknowledge within 2 working days.',
      },
      {
        id: 'adr-fos',
        heading: '2. Escalation & Financial Ombudsman',
        body: 'If we cannot resolve a retail finance complaint within 8 weeks, or if you remain dissatisfied with our final response on a credit-broking matter, you have the right to refer the dispute free of charge to the Financial Ombudsman Service.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'finance-cycle-to-work', 'data-rights'],
  },

  'modern-slavery': {
    slug: 'modern-slavery',
    title: 'Modern Slavery & Supply Chain Transparency Statement',
    eyebrow: 'Governance, Ethics & Complaints',
    categorySlug: 'governance-ethics',
    categoryTitle: 'Governance, Ethics & Complaints',
    metaDescription: 'Peak Bikes Ltd commitment against forced labour and human trafficking across global cycling supply chains.',
    summary: 'Due diligence across frame manufacturing, apparel factories, and UK logistics partners.',
    effectiveDate: '1 December 2026',
    version: '1.2',
    keyTakeaways: [
      'Zero tolerance for forced, bonded, or child labour across our operations and tier-1 suppliers.',
      'We partner exclusively with authorised UK distributors and reputable global cycling manufacturers.',
      'Staff and suppliers can report concerns confidentially without retaliation.',
    ],
    sections: [
      {
        id: 'commitment',
        heading: '1. Our Commitment',
        body: 'In line with the principles of the UK Modern Slavery Act 2015, Peak Bikes Ltd is committed to ethical sourcing across bicycle frames, carbon components, technical apparel, and UK warehousing.',
      },
      {
        id: 'due-diligence',
        heading: '2. Supplier Due Diligence',
        body: 'We require partner brands and logistics contractors to uphold safe working hours, fair living wages, and documented right-to-work verification.',
      },
    ],
    relatedSlugs: ['anti-bribery', 'weee-recycling', 'reviews-community'],
  },

  'anti-bribery': {
    slug: 'anti-bribery',
    title: 'Anti-Bribery & Ethical Sourcing Policy',
    eyebrow: 'Governance, Ethics & Complaints',
    categorySlug: 'governance-ethics',
    categoryTitle: 'Governance, Ethics & Complaints',
    metaDescription: 'Zero-tolerance anti-bribery and corruption standards under the UK Bribery Act 2010 at Peak Bikes.',
    summary: 'Strict rules prohibiting kickbacks, improper gifts, and facilitation payments across supplier and trade relationships.',
    effectiveDate: '1 December 2026',
    version: '1.1',
    keyTakeaways: [
      'Full compliance with the UK Bribery Act 2010.',
      'Employees and buyers must not accept undisclosed incentives or gifts from suppliers or distributors.',
      'Brand partnerships and editorial reviews are never influenced by improper inducements.',
    ],
    sections: [
      {
        id: 'zero-tolerance',
        heading: '1. Zero-Tolerance Standard',
        body: 'Peak Bikes Ltd prohibits offering, giving, requesting, or accepting bribes, kickbacks, or facilitation payments in any form, whether directly or through third-party agents.',
      },
      {
        id: 'conflicts',
        heading: '2. Gifts, Hospitality & Conflicts of Interest',
        body: 'Modest trade hospitality (such as product demo days) must be transparently logged and never tied to purchasing decisions or promotional placement.',
      },
    ],
    relatedSlugs: ['modern-slavery', 'disclosures', 'complaints'],
  },

  'reviews-community': {
    slug: 'reviews-community',
    title: 'Verified Reviews & Rider Community Guidelines',
    eyebrow: 'Governance, Ethics & Complaints',
    categorySlug: 'governance-ethics',
    categoryTitle: 'Governance, Ethics & Complaints',
    metaDescription: 'How Peak Bikes verifies product reviews and moderates rider Q&A under UK consumer protection law.',
    summary: 'Zero fake reviews, transparent moderation criteria, and respectful trail community standards.',
    effectiveDate: '1 December 2026',
    version: '1.0',
    keyTakeaways: [
      'We never commission, fabricate, or selectively hide genuine negative product reviews.',
      'Reviews are moderated only for spam, profanity, personal data, or unsafe modification advice.',
      'Verified Buyer badges are awarded only where a matching completed order exists.',
    ],
    sections: [
      {
        id: 'review-integrity',
        heading: '1. Review Authenticity (DMCC Act Compliance)',
        body: 'In accordance with the UK Digital Markets, Competition and Consumers Act 2024, Peak Bikes prohibits fake or undisclosed incentivised reviews. Both positive and critical rider feedback are published when genuine.',
      },
      {
        id: 'moderation',
        heading: '2. Moderation Standards',
        body: 'We remove submissions containing abusive language, personal contact details, off-topic promotional links, or dangerous mechanical/battery modification instructions.',
      },
    ],
    relatedSlugs: ['acceptable-use', 'disclosures', 'terms-of-use'],
  },
}

export function getLegalPolicy(slug: string): LegalPolicy | null {
  return LEGAL_POLICIES[slug] || null
}

export function getPolicyTocItems(policy: LegalPolicy): { id: string; heading: string }[] {
  return policy.sections.map((s) => ({ id: s.id, heading: s.heading }))
}
