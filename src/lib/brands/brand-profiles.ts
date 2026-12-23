export type BrandKind = 'manufacturer' | 'house' | 'flagship'
export type BrandVisualTheme = 'light' | 'dark' | 'editorial'
export type BrandPriorityTier = 'P1' | 'P2' | 'P3'

export interface BrandPalette {
  primary: string
  accent: string
  surface: string
  text: string
}

export interface BrandFaqItem {
  question: string
  answer: string
}

export interface BrandEditorialContent {
  summary: string
  knownFor: string
  buyingGuidance: string
  compatibilityNotes: string[]
  keyFamilies: string[]
  workshopNote: string
}

export interface BrandProfileFallback {
  slug: string
  brandKind: BrandKind
  priorityTier: BrandPriorityTier
  visualTheme: BrandVisualTheme
  palette: BrandPalette
  tagline: string
  websiteUrl: string
  disciplines: string[]
  editorial: BrandEditorialContent
  faqs: BrandFaqItem[]
  seoTitle: string
  seoDescription: string
  editorialQualityApproved: boolean
}

export const BRAND_PROFILES: Record<string, BrandProfileFallback> = {
  shimano: {
    slug: 'shimano',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'light',
    palette: { primary: '#003C71', accent: '#0066B3', surface: '#F4F7FA', text: '#17191B' },
    tagline: 'Japanese drivetrain & 4-piston hydraulic braking precision',
    websiteUrl: 'https://www.shimano.com',
    disciplines: ['Enduro', 'Trail', 'Cross-Country', 'Electric MTB'],
    editorial: {
      summary:
        'Shimano sets the global benchmark for durable mountain bike drivetrains, Ice-Tech 4-piston hydraulic disc brakes, and e-bike drive systems.',
      knownFor:
        'Deore XT M8100/M8120 12-speed groupsets, 4-piston Servo-Wave brakesets, and XTR race components.',
      buyingGuidance:
        'Upgrade to Shimano Deore XT M8120 4-piston brakes for consistent lever feel on long, steep descents. Match with Ice-Tech rotors and genuine Shimano mineral oil bleeds.',
      compatibilityNotes: [
        'Uses Shimano hydraulic mineral oil only — never DOT brake fluid.',
        'I-SPEC EV brake levers mount directly to compatible Shimano 12-speed shifters for a clean cockpit.',
      ],
      keyFamilies: ['Deore XT', 'XTR', 'SLX', 'Saint'],
      workshopNote:
        'Our Chesterfield workshop bleeds hydraulic brakes and fits pads.',
    },
    faqs: [
      {
        question: 'What brake fluid do Shimano Deore XT M8120 brakes use?',
        answer:
          'All Shimano hydraulic disc brakes use Shimano genuine mineral oil, never DOT 4 or DOT 5.1 fluid.',
      },
    ],
    seoTitle: 'Shimano MTB Brakes & Drivetrain Components | Peak Bikes',
    seoDescription:
      'Shop Shimano Deore XT M8120 4-piston hydraulic disc brakes and MTB components at Peak Bikes with UK workshop fitting.',
    editorialQualityApproved: true,
  },
  'dt-swiss': {
    slug: 'dt-swiss',
    brandKind: 'manufacturer',
    priorityTier: 'P1',
    visualTheme: 'light',
    palette: { primary: '#17191B', accent: '#E21219', surface: '#F7F7F5', text: '#17191B' },
    tagline: 'Swiss precision wheelsets & Ratchet System hubs',
    websiteUrl: 'https://www.dtswiss.com',
    disciplines: ['Enduro', 'Trail', 'All-Mountain', 'Gravel', 'Road'],
    editorial: {
      summary:
        'DT Swiss engineers precision alloy and carbon wheelsets built around their serviceable Ratchet System freehubs for long-term reliability in demanding trail and enduro conditions.',
      knownFor:
        'EX 1700 Spline 30 enduro wheelsets, XM 1700 trail wheels, and 350 / 240 Ratchet hubs.',
      buyingGuidance:
        'The EX 1700 Spline 30 pairs a 30mm internal rim width with a 350 Ratchet 36 SL hub—ideal for 2.4"–2.6" enduro tyres. Confirm your axle standard (Boost 110x15 / 148x12) and freehub body (MicroSpline or XD).',
      compatibilityNotes: [
        '30mm internal rim width matches Maxxis Wide Trail (WT) tyres.',
        'DT Swiss Ratchet freehub bodies can be swapped tool-free between Shimano MicroSpline and SRAM XD.',
      ],
      keyFamilies: ['EX 1700 Spline', 'XM 1700 Spline', 'EXC 1501', '350 Hub', '240 Hub'],
      workshopNote:
        'Wheel truing, spoke tensioning, and Ratchet hub servicing available at Peak Bikes Chesterfield.',
    },
    faqs: [
      {
        question: 'Can I change the freehub on DT Swiss EX 1700 wheels?',
        answer:
          'Yes. DT Swiss Ratchet System hubs allow tool-free conversion between Shimano MicroSpline, SRAM XD, and HG freehub bodies.',
      },
    ],
    seoTitle: 'DT Swiss MTB Wheelsets & Ratchet Hubs | Peak Bikes',
    seoDescription:
      'Shop DT Swiss EX 1700 Spline 30 enduro wheelsets at Peak Bikes with UK workshop wheel support.',
    editorialQualityApproved: true,
  },
  renthal: {
    slug: 'renthal',
    brandKind: 'manufacturer',
    priorityTier: 'P2',
    visualTheme: 'dark',
    palette: { primary: '#17191B', accent: '#D4AF37', surface: '#1A1A1A', text: '#FFFFFF' },
    tagline: 'Championship-proven carbon & alloy MTB cockpits',
    websiteUrl: 'https://www.renthal.com',
    disciplines: ['Enduro', 'Downhill', 'Trail'],
    editorial: {
      summary:
        'Renthal brings decades of World Championship motocross and mountain bike cockpit engineering to ultra-durable handlebars, stems, and grips.',
      knownFor: 'Fatbar Carbon 35, Fatbar Alloy, Apex 35 stems, and Lock-On grips.',
      buyingGuidance:
        'Match your stem clamp diameter (35mm vs 31.8mm) before selecting a Fatbar Carbon 35, and choose your rise (20mm–40mm) to dial in front-end stack height.',
      compatibilityNotes: ['35mm clamp diameter requires a 35mm MTB stem such as the Renthal Apex 35.'],
      keyFamilies: ['Fatbar Carbon 35', 'Fatbar Alloy', 'Apex 35', 'Integra'],
      workshopNote: 'Precision carbon bar cutting and torque-wrench cockpit installation available in-store.',
    },
    faqs: [
      {
        question: 'Can Renthal Fatbar Carbon 35 handlebars be cut shorter?',
        answer:
          'Yes, Renthal Fatbar Carbon 35 bars include width markings and can be trimmed using a fine-tooth carbon saw guide.',
      },
    ],
    seoTitle: 'Renthal MTB Handlebars & Stems | Peak Bikes',
    seoDescription:
      'Shop Renthal Fatbar Carbon 35 handlebars and championship MTB cockpits at Peak Bikes.',
    editorialQualityApproved: false,
  },
}

export function getBrandProfileFallback(slug: string): BrandProfileFallback | null {
  return BRAND_PROFILES[slug] || null
}
