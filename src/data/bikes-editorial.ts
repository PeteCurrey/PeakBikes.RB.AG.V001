export type BikeCategorySlug = 'mountain' | 'road' | 'gravel' | 'electric' | 'kids'

export interface EditorialSubcategory {
  slug: string
  title: string
  eyebrow: string
  description: string
  href: string
  image: string
  imageAlt: string
  specs?: string
}

export interface EditorialBuyingPillar {
  number: string
  title: string
  summary: string
  detail: string
  linkLabel?: string
  linkHref?: string
}

export interface EditorialGuideLink {
  eyebrow: string
  title: string
  description: string
  href: string
  cta: string
}

export interface BikeCategoryConfig {
  slug: BikeCategorySlug
  name: string
  navLabel: string
  heroEyebrow: string
  heroHeadline: string
  heroCopy: string
  heroImage: string
  heroImageAlt: string
  cardDescription: string
  cardImage: string
  cardImageAlt: string
  editorialIntro: {
    eyebrow: string
    heading: string
    lead: string
    body: string
    highlights: { label: string; value: string }[]
  }
  subcategories: EditorialSubcategory[]
  featuredSlugs: string[]
  catalogueHref: string
  catalogueCta: string
  emptyCatalogueNotice?: {
    eyebrow: string
    heading: string
    body: string
    primaryCta: { label: string; href: string }
    secondaryCta: { label: string; href: string }
  }
  brandIds: string[]
  buyingGuide: {
    eyebrow: string
    heading: string
    intro: string
    pillars: EditorialBuyingPillar[]
  }
  editorialLinks: EditorialGuideLink[]
  seo: {
    title: string
    description: string
    canonical: string
  }
}

export const BIKE_CATEGORY_ORDER: BikeCategorySlug[] = [
  'mountain',
  'road',
  'gravel',
  'electric',
  'kids',
]

export const BIKE_CATEGORIES: Record<BikeCategorySlug, BikeCategoryConfig> = {
  mountain: {
    slug: 'mountain',
    name: 'Mountain Bikes',
    navLabel: 'Mountain Bikes',
    heroEyebrow: 'Peak Bikes · Mountain',
    heroHeadline: 'BUILT FOR THE TRAILS.',
    heroCopy:
      'Find a bike for the trails you ride, from flowing singletrack to steep descents.',
    heroImage: '/peak-bikes-hero.png',
    heroImageAlt: 'Mountain biker descending a rocky trail',
    cardDescription:
      'Full suspension, trail hardtails and gravity bikes.',
    cardImage: '/images/editorial/hero-trail-line.jpg',
    cardImageAlt: 'Mountain biker on a trail',
    editorialIntro: {
      eyebrow: 'Where to Start',
      heading: 'Choose the bike for the trails you ride most.',
      lead: 'More travel is not always better. A hardtail suits smoother trails and long days, while a longer-travel bike earns its weight on steep, rough ground.',
      body: 'Compare bikes by suspension travel, wheel size and frame material, then check the size chart before you order. If you are not sure, send us a question.',
      highlights: [
        { label: 'Typical Travel', value: '100mm to 200mm' },
        { label: 'Wheel Sizes', value: '29", 27.5" & mixed' },
        { label: 'Frame Materials', value: 'Carbon, alloy & steel' },
      ],
    },
    subcategories: [
      {
        slug: 'full-suspension',
        title: 'Full Suspension',
        eyebrow: 'Trail, Enduro & All-Mountain',
        description:
          'Suspension at both ends, for grip and control on rough and steep trails.',
        href: '/bikes/full-suspension',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Full suspension enduro mountain bike',
        specs: 'Typically 130mm to 170mm',
      },
      {
        slug: 'hardtail',
        title: 'Hardtail',
        eyebrow: 'Simple & Direct',
        description:
          'Suspension at the front only. Lighter, simpler and easier to look after.',
        href: '/bikes/hardtail',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Hardtail trail mountain bike',
        specs: 'Typically 100mm to 140mm',
      },
      {
        slug: 'downhill',
        title: 'Downhill & Gravity',
        eyebrow: 'Bike Park & Uplift',
        description:
          'Long-travel bikes for bike parks and uplift days.',
        href: '/bikes/downhill',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Downhill gravity mountain bike',
        specs: 'Typically 180mm to 200mm',
      },
      {
        slug: 'dirt-jump',
        title: 'Dirt Jump & Pumptrack',
        eyebrow: 'Pumptrack & Jumps',
        description:
          'Small, strong bikes for pumptracks, skateparks and jumps.',
        href: '/bikes/dirt-jump',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Dirt jump mountain bike',
        specs: 'Often 26" wheels',
      },
      {
        slug: 'electric',
        title: 'Electric Mountain Bikes',
        eyebrow: 'Pedal Assist',
        description:
          'A motor adds to your own effort, so you can ride further or climb more.',
        href: '/bikes/electric',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Electric mountain bike',
        specs: 'Motor · Battery',
      },
      {
        slug: 'kids',
        title: 'Youth & Junior MTBs',
        eyebrow: '24" Trail Progression',
        description:
          'Bikes sized for young riders, with parts they can use easily.',
        href: '/bikes/kids',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Youth trail mountain bike',
        specs: 'Often 24" wheels',
      },
    ],
    featuredSlugs: [],
    catalogueHref: '/bikes/all?cat=bikes',
    catalogueCta: 'View All Mountain Bikes',
    brandIds: ['shimano', 'dt-swiss', 'renthal'],
    buyingGuide: {
      eyebrow: 'Mountain Bike Buying Guide',
      heading: 'Choosing the right travel, wheel size, and chassis.',
      intro:
        'Start with the trails you ride most often. Match suspension travel and head angle to your terrain before dialling in frame size.',
      pillars: [
        {
          number: '01',
          title: 'Suspension Travel & Platform',
          summary: '140mm Hardtail vs 160mm Enduro vs 200mm DH',
          detail:
            'A 140mm trail hardtail rewards efficiency and feedback on rolling singletrack. Step up to 160mm full suspension for steep enduro stages, or 200mm dual-crown for dedicated uplift and bike-park riding.',
        },
        {
          number: '02',
          title: '29" vs Mullet (29/27.5")',
          summary: 'Rollover speed or rear-end agility',
          detail:
            'Full 29" wheels carry momentum effortlessly over rough ground. Mullet setups pair a 29" front wheel for tracking precision with a 27.5" rear for tighter cornering and extra clearance on steep chutes.',
        },
        {
          number: '03',
          title: 'Carbon vs Hydroformed Alloy',
          summary: 'Weight savings vs rugged durability',
          detail:
            'High-modulus carbon monocoque frames shave weight and sharpen acceleration for long climbs. Hydroformed 6061-T6 alloy delivers dependable strength and value for hard-charging trail and gravity builds.',
        },
        {
          number: '04',
          title: 'Reach, Stack & Frame Sizing',
          summary: 'Dial in your cockpit fit',
          detail:
            'Modern trail geometry relies on reach and seat-tube angle rather than old-school top-tube measurements. Check our sizing guide before ordering.',
          linkLabel: 'Read Sizing & Geometry Guide',
          linkHref: '/info/advice',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Technical Resource',
        title: 'MTB Sizing & Geometry Guide',
        description:
          'Understand reach, stack, head tube angles, and how to match frame size to your height and discipline.',
        href: '/info/advice',
        cta: 'Read Sizing Guide',
      },
      {
        eyebrow: 'Workshop',
        title: 'Servicing and Repairs',
        description:
          'See what our Chesterfield workshop does and book your bike in.',
        href: '/services',
        cta: 'See Workshop Services',
      },
      {
        eyebrow: 'Buying Online',
        title: 'Delivery and Returns',
        description:
          'What delivery costs, and how to send something back.',
        href: '/legal/shipping-delivery',
        cta: 'Read About Delivery',
      },
    ],
    seo: {
      title: 'Mountain Bikes | Full Suspension, Hardtail & Gravity | Peak Bikes',
      description:
        'Compare full suspension, hardtail, downhill and electric mountain bikes, with sizing advice from Peak Bikes in Chesterfield.',
      canonical: '/bikes/mountain',
    },
  },

  road: {
    slug: 'road',
    name: 'Road Bikes',
    navLabel: 'Road Bikes',
    heroEyebrow: 'Peak Bikes · Tarmac & Endurance',
    heroHeadline: 'ENGINEERED FOR SPEED.',
    heroCopy:
      'Road bikes for long climbs, fast group rides and all-day distance.',
    heroImage: '/images/editorial/hero-trail-line.jpg',
    heroImageAlt: 'Road cyclist riding along open mountain tarmac pass',
    cardDescription:
      'Lightweight climbing frames, aero race silhouettes, and long-distance endurance road geometry.',
    cardImage: '/images/editorial/hero-trail-line.jpg',
    cardImageAlt: 'Precision road bicycle on tarmac',
    editorialIntro: {
      eyebrow: 'Tarmac Architecture',
      heading: 'Efficiency measured in watts, compliance built for British roads.',
      lead: 'Modern road riding demands more than stiffness alone. Wide tubeless tyre clearances, balanced stack-to-reach ratios, and hydraulic disc control define the contemporary road machine.',
      body: 'Think about how far you ride, how upright you like to sit and how rough your roads are. Those three answers narrow the choice quickly.',
      highlights: [
        { label: 'Focus', value: 'Aero, Climb & Endurance' },
        { label: 'Braking', value: 'Hydraulic Disc Control' },
        { label: 'Tyres', value: '28mm to 34mm' },
      ],
    },
    subcategories: [
      {
        slug: 'endurance-road',
        title: 'Endurance Road',
        eyebrow: 'All-Day Geometry',
        description:
          'Slightly taller head tubes and compliant seatstays engineered to absorb rough chipseal over 100km+ days.',
        href: '/info/advice',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Endurance road bike',
        specs: 'Comfort Geometry · 32mm+ Clearance',
      },
      {
        slug: 'aero-race',
        title: 'Aero & Race',
        eyebrow: 'Low-Drag Profiles',
        description:
          'Truncated aerofoil tube shapes and integrated cockpits built to hold high speeds in the peloton or solo.',
        href: '/info/advice',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Aero race road bike',
        specs: 'Integrated Cockpit · Race Fit',
      },
      {
        slug: 'climbing-lightweight',
        title: 'Lightweight Climbing',
        eyebrow: 'High Stiffness-to-Weight',
        description:
          'Minimalist carbon layups and compact gearing tuned for steep gradients and rapid accelerations.',
        href: '/info/advice',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Lightweight climbing road bike',
        specs: 'Carbon Layup · Compact Gearing',
      },
    ],
    featuredSlugs: [],
    catalogueHref: '/bikes/all',
    catalogueCta: 'Browse All Bikes',
    emptyCatalogueNotice: {
      eyebrow: 'Road Bikes',
      heading: 'We have no road bikes to order online at the moment.',
      body: 'Browse the bikes we do have, or tell us what you are looking for.',
      primaryCta: { label: 'See All Bikes', href: '/bikes/all' },
      secondaryCta: { label: 'Contact Us', href: '/info/contact' },
    },
    brandIds: ['shimano', 'dt-swiss', 'renthal'],
    buyingGuide: {
      eyebrow: 'Road Bike Buying Guide',
      heading: 'Three things to settle before you choose.',
      intro:
        'Whether you are targeting sportives, fast club runs, or solo mountain passes, frame geometry and tyre volume shape every mile.',
      pillars: [
        {
          number: '01',
          title: 'Endurance vs Race Geometry',
          summary: 'Stack-to-reach dictates your riding posture',
          detail:
            'Race frames place the bars lower and further forward for aerodynamic efficiency. Endurance frames raise the stack slightly to reduce neck and lower-back fatigue on long rides.',
        },
        {
          number: '02',
          title: 'Tyre Clearance & Tubeless',
          summary: '28mm to 34mm for grip and comfort',
          detail:
            'Wider tyres run at lower pressures roll faster on imperfect tarmac while dramatically improving wet-weather cornering confidence.',
        },
        {
          number: '03',
          title: 'Gearing for UK Gradients',
          summary: 'Compact 50/34T or semi-compact 52/36T',
          detail:
            'Pair a 50/34T chainset with an 11-34T cassette if your routes include 15%+ climbs; choose 52/36T for flatter, faster group pace.',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Sizing & Fit',
        title: 'Geometry & Frame Sizing Explained',
        description:
          'Learn how stack, reach, and standover measurements translate to a confident, sustainable riding position.',
        href: '/info/advice',
        cta: 'View Geometry Guide',
      },
      {
        eyebrow: 'Workshop',
        title: 'Servicing and Repairs',
        description:
          'See what our Chesterfield workshop does and book your bike in.',
        href: '/services',
        cta: 'See Workshop Services',
      },
      {
        eyebrow: 'Buying Online',
        title: 'Delivery and Returns',
        description:
          'What delivery costs, and how to send something back.',
        href: '/legal/shipping-delivery',
        cta: 'Read About Delivery',
      },
    ],
    seo: {
      title: 'Road Bikes | Endurance, Aero & Climbing | Peak Bikes',
      description:
        'Compare endurance, aero and climbing road bikes, with guidance on fit, tyres and gearing.',
      canonical: '/bikes/road',
    },
  },

  gravel: {
    slug: 'gravel',
    name: 'Gravel Bikes',
    navLabel: 'Gravel Bikes',
    heroEyebrow: 'Peak Bikes · All-Road & Adventure',
    heroHeadline: 'BEYOND THE TARMAC.',
    heroCopy:
      'Built for bridleways, forest fire roads, and multi-day epics where the paved road ends and the real route begins.',
    heroImage: '/images/editorial/hero-trail-line.jpg',
    heroImageAlt: 'Cyclist riding off-road gravel and forest trail',
    cardDescription:
      'Mixed-surface versatility with generous tyre clearance, flared bars, and expedition mounting.',
    cardImage: '/images/editorial/hero-trail-line.jpg',
    cardImageAlt: 'Gravel and all-road adventure cycling',
    editorialIntro: {
      eyebrow: 'Mixed-Terrain Capability',
      heading: 'One platform for B-roads, bridleways, and cross-country link-ups.',
      lead: 'Gravel riding bridges the gap between road efficiency and off-road composure. Slackened head angles, 45mm+ tyre clearance, and wide-range 1x drivetrains keep you moving across unpredictable surfaces.',
      body: 'In the UK, rough limestone tracks and muddy bridleways reward tubeless setups and reliable hydraulic braking. If you ride rougher singletrack, a trail hardtail may suit you better.',
      highlights: [
        { label: 'Terrain', value: 'Tarmac to Bridleway' },
        { label: 'Tubeless Ready', value: 'Low-Pressure Traction' },
        { label: 'Drivetrain', value: 'Wide-Range 1x & 2x' },
      ],
    },
    subcategories: [
      {
        slug: 'adventure-gravel',
        title: 'Adventure & Bikepacking',
        eyebrow: 'Multi-Day Capacity',
        description:
          'Relaxed geometry with fork, top-tube, and rack mounts for self-supported overnighters and long-distance tracks.',
        href: '/info/advice',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Adventure gravel cycling',
        specs: '45mm–50mm Clearance · Pack Mounts',
      },
      {
        slug: 'fast-gravel',
        title: 'Fast Gravel & All-Road',
        eyebrow: 'Race-Paced Mixed Surface',
        description:
          'Snappier wheelbase and lighter tube profiles for fast forest roads, towpaths, and gravel events.',
        href: '/info/advice',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Fast gravel bike',
        specs: '40mm–45mm Clearance · 1x Drivetrain',
      },
      {
        slug: 'trail-hardtail-crossover',
        title: 'Trail Hardtail Alternatives',
        eyebrow: 'Trail Platform',
        description:
          'Need more control on rocky bridleways? A trail hardtail may suit you better.',
        href: '/bikes/hardtail',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Trail Hardtail Mountain Bike',
        specs: 'Front suspension',
      },
    ],
    featuredSlugs: [],
    catalogueHref: '/bikes/all',
    catalogueCta: 'Browse All Bikes',
    emptyCatalogueNotice: {
      eyebrow: 'Gravel Bikes',
      heading: 'We have no gravel bikes to order online at the moment.',
      body: 'For bridleways and mixed surfaces, look at trail hardtails, or tell us what you are looking for.',
      primaryCta: { label: 'Explore Trail Hardtails', href: '/bikes/hardtail' },
      secondaryCta: { label: 'Shop Tubeless & Repair', href: '/accessories/tubeless' },
    },
    brandIds: ['shimano', 'dt-swiss', 'renthal'],
    buyingGuide: {
      eyebrow: 'Gravel Buying Guide',
      heading: 'Dialling in tyre volume, gearing, and tubeless reliability.',
      intro:
        'British gravel ranges from smooth canal towpaths to rocky moorland tracks. Spec your setup for the roughest 20% of your route.',
      pillars: [
        {
          number: '01',
          title: 'Tyre Clearance & Tread',
          summary: '40mm for speed, 45–50mm for UK mud',
          detail:
            'Wider tyres cushion washboard gravel and prevent pinch flats. Choose fast-rolling centre treads with pronounced shoulder knobs for wet corners.',
        },
        {
          number: '02',
          title: '1x Wide-Range Drivetrains',
          summary: 'Simplicity and clutch chain retention',
          detail:
            'A clutched 1x rear derailleur paired with a 10-50T or 10-52T cassette eliminates front-mech mud clogs and keeps chains quiet over rough ground.',
        },
        {
          number: '03',
          title: 'Tubeless Conversion',
          summary: 'Essential for bridleway thorns and flint',
          detail:
            'Running tubeless sealant lets you drop tyre pressures safely for traction while sealing small punctures automatically mid-ride.',
          linkLabel: 'Shop Tubeless Kits',
          linkHref: '/accessories/tubeless',
        },
        {
          number: '04',
          title: 'Night Riding & Visibility',
          summary: 'High-lumen bar and helmet lighting',
          detail:
            'Extend winter gravel loops after dark with reliable high-output trail and all-road lighting.',
          linkLabel: 'Explore Bike Lights',
          linkHref: '/accessories/lights',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Trail Crossover',
        title: 'Trail Hardtails',
        description:
          'A trail hardtail can be the better choice for rough bridleways.',
        href: '/bikes/hardtail',
        cta: 'Explore Trail Hardtails',
      },
      {
        eyebrow: 'Puncture Protection',
        title: 'Tubeless Sealant & Trail Repair',
        description:
          'Sealant, valves and plug kits that help you deal with a puncture on the trail.',
        href: '/accessories/tubeless',
        cta: 'Shop Tubeless',
      },
      {
        eyebrow: 'Workshop',
        title: 'Servicing and Repairs',
        description:
          'See what our Chesterfield workshop does and book your bike in.',
        href: '/services',
        cta: 'See Workshop Services',
      },
    ],
    seo: {
      title: 'Gravel Bikes & All-Road Adventure | Peak Bikes',
      description:
        'Guidance on gravel bikes, tyre width, gearing and tubeless setup from Peak Bikes.',
      canonical: '/bikes/gravel',
    },
  },

  electric: {
    slug: 'electric',
    name: 'Electric Bikes',
    navLabel: 'Electric Bikes',
    heroEyebrow: 'Peak Bikes · Pedal Assist',
    heroHeadline: 'AMPLIFY EVERY CLIMB.',
    heroCopy:
      'Pedal-assist mountain bikes for bigger loops and steeper climbs.',
    heroImage: '/images/login/rider-trail.jpg',
    heroImageAlt: 'Mountain biker on a forest trail',
    cardDescription:
      'Pedal-assist bikes for longer rides and steeper climbs.',
    cardImage: '/images/editorial/hero-trail-line.jpg',
    cardImageAlt: 'Mountain biker on a trail',
    editorialIntro: {
      eyebrow: 'Where to Start',
      heading: 'Look at the whole bike, not only the motor.',
      lead: 'Torque, measured in newton metres (Nm), tells you how hard a motor can push. Battery size, in watt-hours (Wh), is the best guide to range.',
      body: 'An e-bike is heavier than an ordinary bike, so strong brakes and wheels matter more. In Great Britain, the motor must stop helping at 15.5 mph for the bike to count as a pedal cycle.',
      highlights: [
        { label: 'Motor Power', value: 'Torque in Nm' },
        { label: 'Range', value: 'Battery in Wh' },
        { label: 'Assistance Limit', value: '15.5 mph' },
      ],
    },
    subcategories: [
      {
        slug: 'electric-mtb',
        title: 'Electric Mountain Bikes',
        eyebrow: 'Trail & Enduro',
        description:
          'Full suspension and hardtail bikes with pedal assist.',
        href: '/bikes/all?category=Electric+MTB',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Full-Power Electric Mountain Bike',
        specs: 'Compare torque and battery',
      },
      {
        slug: 'emtb-components',
        title: 'Brakes for E-Bikes',
        eyebrow: 'Brakes',
        description:
          'Four-piston brakes and larger rotors help to control the extra weight.',
        href: '/components/brakes',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: '4-piston hydraulic disc brakes',
        specs: 'Check your frame first',
      },
      {
        slug: 'emtb-battery-care',
        title: 'Battery Safety & Charging',
        eyebrow: 'Charging & Storage',
        description:
          'How to charge and store a battery, and the signs that something is wrong.',
        href: '/legal/ebike-battery-safety',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'E-MTB battery safety guide',
        specs: 'Safety guide',
      },
    ],
    featuredSlugs: [],
    catalogueHref: '/bikes/all?category=Electric+MTB',
    catalogueCta: 'Browse Electric Bikes',
    brandIds: ['shimano', 'dt-swiss', 'renthal'],
    buyingGuide: {
      eyebrow: 'Electric Bike Buying Guide',
      heading: 'Motor, battery and brakes.',
      intro:
        'Battery capacity and motor tuning determine how far and how naturally your e-bike climbs.',
      pillars: [
        {
          number: '01',
          title: 'Motor Torque & Modulation',
          summary: 'How hard the motor can push',
          detail:
            'More torque helps on steep climbs, but how smoothly the motor delivers it matters just as much. Check the figure on each product page.',
        },
        {
          number: '02',
          title: 'Battery Size',
          summary: 'The best guide to range',
          detail:
            'A bigger battery takes you further and weighs more. Hills, cold weather, rider weight and assist level all change the range.',
        },
        {
          number: '03',
          title: 'Brakes & Wheels',
          summary: 'Made for the extra weight',
          detail:
            'Look for four-piston brakes, large rotors, and wheels and tyres rated for e-bikes.',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Safety',
        title: 'E-MTB Battery Safety Guide',
        description:
          'How to charge, store and look after your battery.',
        href: '/legal/ebike-battery-safety',
        cta: 'Read Safety Guide',
      },
      {
        eyebrow: 'Buying Online',
        title: 'Delivery and Returns',
        description:
          'What delivery costs, and how to send something back.',
        href: '/legal/shipping-delivery',
        cta: 'Read About Delivery',
      },
      {
        eyebrow: 'Workshop',
        title: 'Servicing and Repairs',
        description:
          'See what our Chesterfield workshop does and book your bike in.',
        href: '/services',
        cta: 'See Workshop Services',
      },
    ],
    seo: {
      title: 'Electric Mountain Bikes | Peak Bikes',
      description:
        'Compare electric mountain bikes by motor torque, battery size and suspension travel, with battery safety advice.',
      canonical: '/bikes/electric',
    },
  },

  kids: {
    slug: 'kids',
    name: "Kids' Bikes",
    navLabel: "Kids' Bikes",
    heroEyebrow: 'Peak Bikes · Young Riders',
    heroHeadline: 'BUILT FOR FUTURE RIDERS.',
    heroCopy:
      'Find a bike that fits now, with brakes and gears that small hands can use.',
    heroImage: '/images/editorial/hero-trail-line.jpg',
    heroImageAlt: 'Youth mountain bike trail session',
    cardDescription:
      'Bikes sized for young riders.',
    cardImage: '/images/editorial/hero-trail-line.jpg',
    cardImageAlt: 'Mountain biker on a trail',
    editorialIntro: {
      eyebrow: 'Where to Start',
      heading: 'Fit and weight matter most.',
      lead: 'Heavy, poorly proportioned bikes hold young riders back. Look for a light frame, brake levers within easy reach and simple gears.',
      body: 'Buy the size that fits today. A bike that is too big is harder to control and less fun to ride.',
      highlights: [
        { label: 'Wheel Sizes', value: 'Up to 26"' },
        { label: 'Brakes', value: 'Easy to reach' },
        { label: 'Gears', value: 'Simple to use' },
      ],
    },
    subcategories: [
      {
        slug: 'youth-trail-24',
        title: '24" Youth Trail MTBs',
        eyebrow: 'Trail Riding',
        description:
          'Mountain bikes for riders who have outgrown 20" wheels.',
        href: '/bikes/all?subcat=kids',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: '24-inch Youth Trail Mountain Bike',
        specs: 'About 130cm to 150cm tall',
      },
      {
        slug: 'dirt-jump-progression',
        title: '26" Dirt Jump & Pumptrack',
        eyebrow: 'Next-Step Progression',
        description:
          'For older youth and teens progressing to pumptracks, dirt jumps, and skatepark lines.',
        href: '/bikes/dirt-jump',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: '26-inch Dirt Jump Bike',
        specs: 'For older riders',
      },
      {
        slug: 'youth-protection',
        title: 'Helmets & Trail Protection',
        eyebrow: 'Helmets & Pads',
        description:
          'Helmets, knee pads and elbow pads for new and growing riders.',
        href: '/helmets',
        image: '/images/editorial/hero-trail-line.jpg',
        imageAlt: 'Mountain bike helmets and protection',
        specs: 'Trail & Full-Face',
      },
    ],
    featuredSlugs: [],
    catalogueHref: '/bikes/all?subcat=kids',
    catalogueCta: "Browse Kids' Bikes",
    brandIds: ['shimano', 'dt-swiss', 'renthal'],
    buyingGuide: {
      eyebrow: "Kids' Bike Buying Guide",
      heading: 'Getting wheel size, weight, and braking right for young riders.',
      intro:
        'A bike that fits today — without being oversized to "grow into" — builds far more skill and confidence on the trail.',
      pillars: [
        {
          number: '01',
          title: '24" Wheel Format (General Guidance)',
          summary: 'Typical rider height guidance: ~130cm to 150cm',
          detail:
            'As general sizing guidance, 24" wheels balance trail rollover stability with manageable standover height so younger riders can put a foot down cleanly.',
        },
        {
          number: '02',
          title: 'Hydraulic Disc Brakes',
          summary: 'One-finger control for smaller hands',
          detail:
            'Hydraulic levers require far less grip strength than mechanical cables, letting young riders modulate speed safely on steep descents.',
        },
        {
          number: '03',
          title: '1x Drivetrain Simplicity',
          summary: 'No front derailleur confusion',
          detail:
            'A single chainring up front means one shifter to learn, fewer dropped chains, and lighter overall bike weight.',
        },
        {
          number: '04',
          title: 'Sizing & Workshop Fit',
          summary: 'Check geometry before ordering',
          detail:
            'Review our sizing guide or message our workshop team for height-based recommendations.',
          linkLabel: 'View Sizing Guide',
          linkHref: '/info/advice',
        },
      ],
    },
    editorialLinks: [
      {
        eyebrow: 'Sizing Advice',
        title: 'Sizing & Geometry Guide',
        description:
          'How to measure inside leg and reach so a youth bike feels natural from the very first pedal stroke.',
        href: '/info/advice',
        cta: 'Read Sizing Guide',
      },
      {
        eyebrow: 'Safety First',
        title: 'Trail & Full-Face Helmets',
        description:
          'Compare helmets for trail riding and bike parks.',
        href: '/helmets',
        cta: 'Shop Helmets',
      },
      {
        eyebrow: 'Workshop',
        title: 'Servicing and Repairs',
        description:
          'See what our Chesterfield workshop does and book your bike in.',
        href: '/services',
        cta: 'See Workshop Services',
      },
    ],
    seo: {
      title: "Kids' & Youth Mountain Bikes | Peak Bikes",
      description:
        "Kids' and youth mountain bikes, with advice on wheel size, brakes and fit.",
      canonical: '/bikes/kids',
    },
  },
}

export interface RidingStyleItem {
  id: string
  title: string
  eyebrow: string
  description: string
  href: string
  image: string
  imageAlt: string
}

/**
 * General descriptions of riding styles. They make no claim about stock.
 */
export const RIDE_YOUR_WAY_STYLES: RidingStyleItem[] = [
  {
    id: 'trail',
    title: 'Trail Riding',
    eyebrow: 'Hardtail',
    description: 'Everyday singletrack, with as much climbing as descending.',
    href: '/bikes/hardtail',
    image: '/images/editorial/hero-trail-line.jpg',
    imageAlt: 'Trail riding on singletrack',
  },
  {
    id: 'enduro',
    title: 'Enduro',
    eyebrow: 'Full Suspension',
    description: 'Pedal to the top, then ride steep and rough descents.',
    href: '/bikes/full-suspension',
    image: '/images/editorial/hero-trail-line.jpg',
    imageAlt: 'Enduro mountain biking',
  },
  {
    id: 'downhill',
    title: 'Downhill',
    eyebrow: 'Bike Park & Uplift',
    description: 'Uplift days, bike parks and the steepest tracks.',
    href: '/bikes/downhill',
    image: '/images/editorial/hero-trail-line.jpg',
    imageAlt: 'Downhill mountain biking',
  },
  {
    id: 'emtb',
    title: 'Electric All-Mountain',
    eyebrow: 'Pedal Assist',
    description: 'Pedal assist for longer rides and more climbs.',
    href: '/bikes/electric',
    image: '/images/editorial/hero-trail-line.jpg',
    imageAlt: 'Electric mountain biking',
  },
  {
    id: 'dirt-jump',
    title: 'Dirt Jump & Pumptrack',
    eyebrow: 'Jump Bikes',
    description: 'Pumptracks, jumps and skateparks.',
    href: '/bikes/dirt-jump',
    image: '/images/editorial/hero-trail-line.jpg',
    imageAlt: 'Dirt jump cycling',
  },
  {
    id: 'youth',
    title: 'Youth Trail',
    eyebrow: 'Young Riders',
    description: 'First trail bikes for younger riders.',
    href: '/bikes/kids',
    image: '/images/editorial/hero-trail-line.jpg',
    imageAlt: 'Youth mountain biking',
  },
]

export const MAIN_BIKES_EDITORIAL_ARTICLES: EditorialGuideLink[] = [
  {
    eyebrow: 'Geometry & Fit',
    title: 'MTB Sizing & Geometry Guide',
    description:
      'Decode reach, stack, head-tube angle, and suspension travel to match the right frame size to your riding style.',
    href: '/info/advice',
    cta: 'Read Sizing Guide',
  },
  {
        eyebrow: 'Workshop',
        title: 'Servicing and Repairs',
        description:
          'See what our Chesterfield workshop does and book your bike in.',
        href: '/services',
        cta: 'See Workshop Services',
      },
  {
        eyebrow: 'Buying Online',
        title: 'Delivery and Returns',
        description:
          'What delivery costs, and how to send something back.',
        href: '/legal/shipping-delivery',
        cta: 'Read About Delivery',
      },
  {
    eyebrow: 'E-Bike Care',
    title: 'E-MTB Battery Safety & Storage',
    description:
      'How to charge and store a battery, and what to do if it is damaged.',
    href: '/legal/ebike-battery-safety',
    cta: 'Read Safety Notice',
  },
]

export function isBikeCategorySlug(value: string): value is BikeCategorySlug {
  return (BIKE_CATEGORY_ORDER as string[]).includes(value)
}
