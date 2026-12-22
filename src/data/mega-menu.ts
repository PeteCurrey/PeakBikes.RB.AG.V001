export interface MegaMenuLink {
  label: string
  href: string
  detail?: string
}

export interface MegaMenuColumn {
  heading: string
  links: MegaMenuLink[]
}

export interface MegaMenuCategory {
  id: string
  label: string
  href: string
  columns: MegaMenuColumn[]
  feature: {
    eyebrow: string
    title: string
    body: string
    href: string
    cta: string
    image: string
    imageAlt: string
  }
}

export const PEAK_MEGA_MENU: MegaMenuCategory[] = [
  {
    id: 'bikes',
    label: 'Shop Bikes',
    href: '/bikes',
    columns: [
      {
        heading: 'Bike Categories',
        links: [
          { label: 'Mountain Bikes', href: '/bikes/mountain', detail: 'Full suspension, hardtail & gravity builds' },
          { label: 'Road Bikes', href: '/bikes/road', detail: 'Endurance, aero & alpine climbing' },
          { label: 'Gravel Bikes', href: '/bikes/gravel', detail: 'All-road & bridleway adventure' },
          { label: 'Electric Bikes', href: '/bikes/electric', detail: 'Shimano EP801 85Nm & 720Wh e-MTBs' },
          { label: "Kids' Bikes", href: '/bikes/kids', detail: 'Lightweight 24" alloy trail builds' },
        ],
      },
      {
        heading: 'MTB Disciplines',
        links: [
          { label: 'Full Suspension', href: '/bikes/full-suspension', detail: '160mm enduro & all-mountain' },
          { label: 'Hardtail MTBs', href: '/bikes/hardtail', detail: '140mm responsive trail hardtails' },
          { label: 'Downhill & Gravity', href: '/bikes/downhill', detail: '200mm dual-crown gravity rigs' },
          { label: 'Dirt Jump & 4X', href: '/bikes/dirt-jump', detail: '26" pumptrack & slopestyle' },
        ],
      },
      {
        heading: 'Catalogue & Finance',
        links: [
          { label: 'All Bikes Catalogue', href: '/bikes/all', detail: 'Filter & compare every bike in stock' },
          { label: '0% APR Bike Finance', href: '/info/finance', detail: 'Spread the cost over 12 to 36 months' },
          { label: 'Cycle to Work', href: '/info/cycle-to-work', detail: 'Save up to 42% through your employer' },
          { label: 'Sizing & Geometry Guide', href: '/info/advice', detail: 'Reach, stack & frame size advice' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Flagship Build',
      title: 'Peak Enduro Carbon Pro 29',
      body: '160mm Fox Factory travel, Shimano XT 12-speed, and DT Swiss EX 1700 wheels tuned for Alpine descents.',
      href: '/products/enduro-carbon-pro-29',
      cta: 'View Enduro Pro',
      image: '/peak-bikes-hero.png',
      imageAlt: 'Peak Enduro Carbon Pro 29 Mountain Bike',
    },
  },
  {
    id: 'components',
    label: 'MTB Components',
    href: '/components',
    columns: [
      {
        heading: 'Suspension & Brakes',
        links: [
          { label: 'Suspension Forks', href: '/components/forks', detail: 'Fox 38, RockShox ZEB, Öhlins' },
          { label: 'Rear Shocks', href: '/components/shocks', detail: 'Fox Float X2 & Super Deluxe Coil' },
          { label: 'Hydraulic Disc Brakes', href: '/components/brakes', detail: '4-piston calipers & 203/220mm rotors' },
        ],
      },
      {
        heading: 'Drivetrain & Cockpit',
        links: [
          { label: 'Drivetrain & Groupsets', href: '/components/groupsets', detail: 'SRAM Transmission AXS & Shimano XT' },
          { label: 'Droppers & Cockpit', href: '/components/cockpit', detail: 'Fox Transfer posts, Renthal Fatbar, grips' },
          { label: 'Flat & Clip Pedals', href: '/components/pedals', detail: 'Hope F20, Crankbrothers Stamp, DMR Vault' },
        ],
      },
      {
        heading: 'Wheels & Tyres',
        links: [
          { label: 'MTB Wheels & Wheelsets', href: '/components/wheels', detail: '29", 27.5", Mullet, DT Swiss, Hunt' },
          { label: 'Tyres & Tubeless', href: '/components/tyres', detail: 'Maxxis Assegai, Minion DHR II & inserts' },
          { label: 'All MTB Components', href: '/components', detail: 'Browse every upgrade in stock' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Workshop Upgrades',
      title: 'Fox 38 Factory & SRAM AXS',
      body: 'Dial in your chassis with Kashima-coated suspension and hangerless wireless shifting.',
      href: '/components',
      cta: 'Shop Components',
      image: 'https://images.unsplash.com/photo-1541625602330-2277a4c46182?w=800&q=80',
      imageAlt: 'Mountain Bike Suspension and Drivetrain Components',
    },
  },
  {
    id: 'protection',
    label: 'Protection & Helmets',
    href: '/helmets',
    columns: [
      {
        heading: 'Helmets',
        links: [
          { label: 'Full Face Helmets', href: '/helmets/full-face', detail: 'DH-certified & MIPS protection (Fox Proframe, Bell)' },
          { label: 'Trail & Enduro Helmets', href: '/helmets/trail', detail: 'Extended rear coverage & high airflow' },
          { label: 'All Helmets & Protection', href: '/helmets', detail: 'Browse complete rider safety range' },
        ],
      },
      {
        heading: 'Armour & Optics',
        links: [
          { label: 'Knee & Elbow Pads', href: '/clothing/pads', detail: 'D3O impact armour (Fox Launch, Endura)' },
          { label: 'Body Armour & Spine', href: '/clothing/body-armour', detail: 'Roost guards & full upper protection' },
          { label: 'MTB Goggles', href: '/accessories/goggles', detail: '100%, Smith & Fox roll-off compatible' },
        ],
      },
    ],
    feature: {
      eyebrow: 'MIPS Safety',
      title: 'Fox Proframe RS & D3O Armour',
      body: 'ASTM downhill-certified helmets and flexible impact protection built for all-day pedalling.',
      href: '/helmets',
      cta: 'Shop Protection',
      image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
      imageAlt: 'Mountain Bike Helmets and Protection',
    },
  },
  {
    id: 'clothing',
    label: 'Trail Clothing',
    href: '/clothing',
    columns: [
      {
        heading: 'Outerwear & Jerseys',
        links: [
          { label: 'Waterproof Trail Jackets', href: '/clothing/jackets', detail: 'Endura MT500 & breathable storm gear' },
          { label: 'MTB Pants & Shorts', href: '/clothing/shorts', detail: 'Abrasion-resistant 4-way stretch' },
          { label: 'Technical Riding Jerseys', href: '/clothing/jerseys', detail: 'Quick-dry long & short sleeve' },
        ],
      },
      {
        heading: 'Footwear, Gloves & Layers',
        links: [
          { label: 'Flat Pedal & SPD Shoes', href: '/clothing/shoes', detail: 'Five Ten Stealth S1 rubber & Crankbrothers' },
          { label: 'MTB Gloves', href: '/clothing/gloves', detail: 'Direct lever feel & padded palms' },
          { label: 'Thermal & Base Layers', href: '/clothing/base-layers', detail: 'Moisture-wicking winter trail layers' },
          { label: 'All Trail Clothing', href: '/clothing', detail: 'Browse all riding kit' },
        ],
      },
    ],
    feature: {
      eyebrow: 'All-Weather Kit',
      title: 'Endura MT500 Storm Range',
      body: '64,000g breathability and sealed seams engineered for British trail centres year-round.',
      href: '/clothing',
      cta: 'Shop Trail Clothing',
      image: 'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?w=800&q=80',
      imageAlt: 'Mountain Bike Trail Clothing',
    },
  },
  {
    id: 'accessories',
    label: 'MTB Accessories',
    href: '/accessories',
    columns: [
      {
        heading: 'Trailside & Tubeless',
        links: [
          { label: 'Mudguards & Fenders', href: '/accessories/mudguards', detail: 'RRP ProGuard & Fox fork-mounted fenders' },
          { label: 'Tubeless & Repair Kits', href: '/accessories/tubeless', detail: "Peaty's sealant, bacon strips & plug tools" },
          { label: 'Trail Multi-tools & Pumps', href: '/accessories/tools', detail: 'CO2 inflators & chain breakers' },
        ],
      },
      {
        heading: 'Packs, Lights & Care',
        links: [
          { label: 'Hydration & Hip Packs', href: '/accessories/hydration', detail: 'Evoc, CamelBak & tool roll wraps' },
          { label: 'High-Power Night Lights', href: '/accessories/lights', detail: 'Exposure 2000+ lumen bar & helmet lights' },
          { label: 'Bike Wash & Workshop Lubes', href: '/accessories/cleaning', detail: 'Cleaners, degreasers & wet chain lubes' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Workshop & Trail',
      title: 'Night Riding & Tubeless Prep',
      body: 'Keep every ride moving with high-output lighting, tubeless sealants, and trailside tools.',
      href: '/accessories',
      cta: 'Shop Accessories',
      image: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800&q=80',
      imageAlt: 'Mountain Bike Accessories',
    },
  },
  {
    id: 'brands',
    label: 'Top Brands',
    href: '/brands',
    columns: [
      {
        heading: 'Suspension & Drivetrain',
        links: [
          { label: 'Fox Racing', href: '/brands/fox', detail: 'Factory forks, shocks & helmets' },
          { label: 'RockShox', href: '/brands/rockshox', detail: 'ZEB, Lyrik & Super Deluxe' },
          { label: 'Shimano', href: '/brands/shimano', detail: 'XT, XTR & EP801 e-MTB systems' },
          { label: 'SRAM', href: '/brands/sram', detail: 'Eagle Transmission AXS & Maven brakes' },
          { label: 'Hope Technology', href: '/brands/hope', detail: 'CNC-machined in Barnoldswick, UK' },
        ],
      },
      {
        heading: 'Tyres, Apparel & Hardware',
        links: [
          { label: 'Maxxis', href: '/brands/maxxis', detail: 'Assegai & Minion DHR II trail tyres' },
          { label: 'Endura', href: '/brands/endura', detail: 'Scottish storm-proof trail kit' },
          { label: 'Five Ten', href: '/brands/five-ten', detail: 'Stealth S1 flat & clipless footwear' },
          { label: 'Renthal', href: '/brands/renthal', detail: 'Fatbar Carbon & Apex 35 cockpits' },
          { label: "Peaty's", href: '/brands/peatys', detail: 'LoamFoam & Holeshot tubeless' },
          { label: 'All 50+ MTB Brands', href: '/brands', detail: 'View full manufacturer directory' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Authorised Dealer',
      title: '50+ World-Class Brands',
      body: 'Full UK manufacturer warranty, genuine parts, and workshop-backed setup on every brand we stock.',
      href: '/brands',
      cta: 'Browse All Brands',
      image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&q=80',
      imageAlt: 'Top Mountain Bike Brands',
    },
  },
  {
    id: 'sale',
    label: 'Clearance',
    href: '/sale',
    columns: [
      {
        heading: 'Current Offers',
        links: [
          { label: 'Mountain Bikes Sale', href: '/sale?cat=bikes', detail: 'Save up to £500 on 2027 builds' },
          { label: 'Forks & Components Sale', href: '/sale?cat=components', detail: 'Discounts on Fox, RockShox & SRAM' },
          { label: 'Helmets & Armour Sale', href: '/sale?cat=helmets', detail: 'Clearance pricing on MIPS protection' },
          { label: 'Trail Clothing Clearance', href: '/sale?cat=clothing', detail: 'End-of-line jackets, shorts & shoes' },
          { label: 'View All Clearance Deals', href: '/sale', detail: 'Every reduced item in stock' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Limited Stock',
      title: 'Season 2027 Clearance',
      body: 'Workshop-checked bikes, suspension forks, and trail kit ready for immediate UK dispatch.',
      href: '/sale',
      cta: 'Shop Clearance',
      image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&q=80',
      imageAlt: 'Peak Bikes Clearance Deals',
    },
  },
  {
    id: 'services',
    label: 'Workshop & Mobile',
    href: '/services',
    columns: [
      {
        heading: 'Chesterfield Workshop',
        links: [
          { label: 'Workshop Overview', href: '/services', detail: 'Full service centre & safety inspections' },
          { label: 'Service Plans', href: '/services/plans', detail: 'Essential, Performance, Complete & Overhaul' },
          { label: 'Repairs & Maintenance', href: '/services/repairs', detail: 'Brakes, drivetrain, wheels & e-bike mechanicals' },
          { label: 'Book a Workshop Service', href: '/services/workshop-booking', detail: 'Reserve a slot or submit a booking request' },
        ],
      },
      {
        heading: 'Peak Bikes Mobile',
        links: [
          { label: 'Mobile Bike Shop', href: '/mobile-bike-shop', detail: 'The workshop comes to your home or workplace' },
          { label: 'Mobile Services', href: '/mobile-bike-shop/services', detail: 'Confirmed mobile-capable repairs & tuning' },
          { label: 'Mobile Service Plans', href: '/mobile-bike-shop/service-plans', detail: 'Doorstep servicing packages' },
          { label: 'Coverage Areas & Postcodes', href: '/mobile-bike-shop/areas', detail: 'Check S40–S45, DE4 & DE45 coverage' },
          { label: 'Book Mobile Service', href: '/mobile-bike-shop/book', detail: 'Schedule a mobile workshop visit' },
        ],
      },
      {
        heading: 'Advice, Finance & Support',
        links: [
          { label: '0% APR Finance', href: '/info/finance', detail: 'Interactive monthly payment calculator' },
          { label: 'Cycle to Work', href: '/info/cycle-to-work', detail: 'Tax-free savings calculator' },
          { label: 'Expert Sizing & Advice', href: '/info/advice', detail: 'Frame sizing, travel & suspension setup' },
          { label: 'Legal, Ecommerce & AI Centre', href: '/legal', detail: 'All 24 UK GDPR, ecommerce, AI & safety policies' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Servicing & Mobile',
      title: 'The Workshop Comes To You',
      body: 'Book our Chesterfield workshop or schedule Peak Bikes Mobile at your home or workplace.',
      href: '/mobile-bike-shop',
      cta: 'Explore Mobile Bike Shop',
      image: '/images/login/supplier-workshop.jpg',
      imageAlt: 'Peak Bikes Workshop and Mobile Servicing',
    },
  },
]
