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
          { label: 'Mountain Bikes', href: '/bikes/mountain', detail: 'Full suspension, hardtail and gravity' },
          { label: 'Road Bikes', href: '/bikes/road', detail: 'Endurance, aero and climbing' },
          { label: 'Gravel Bikes', href: '/bikes/gravel', detail: 'All-road and bridleway riding' },
          { label: 'Electric Bikes', href: '/bikes/electric', detail: 'Pedal-assist mountain bikes' },
          { label: "Kids' Bikes", href: '/bikes/kids', detail: 'Bikes for young riders' },
        ],
      },
      {
        heading: 'MTB Disciplines',
        links: [
          { label: 'Full Suspension', href: '/bikes/full-suspension', detail: 'Trail, enduro and all-mountain' },
          { label: 'Hardtail MTBs', href: '/bikes/hardtail', detail: 'Direct, simple trail bikes' },
          { label: 'Downhill & Gravity', href: '/bikes/downhill', detail: 'Bike park and uplift riding' },
          { label: 'Dirt Jump & 4X', href: '/bikes/dirt-jump', detail: 'Pumptrack and slopestyle' },
        ],
      },
      {
        heading: 'Choose a Bike',
        links: [
          { label: 'All Bikes Catalogue', href: '/bikes/all', detail: 'Filter and compare every bike' },
          { label: 'Bike Builder', href: '/builder', detail: 'Plan a bike and check parts against it' },
          { label: 'Sizing & Geometry Guide', href: '/info/advice', detail: 'Reach, stack and frame size' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Mountain Bikes',
      title: 'Explore Mountain Bikes',
      body: 'Compare trail, enduro and gravity bikes by travel, wheel size and frame material.',
      href: '/bikes/mountain',
      cta: 'View Mountain Bikes',
      image: '/peak-bikes-hero.png',
      imageAlt: 'Mountain biker riding a steep, rocky trail',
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
          { label: 'Suspension Forks', href: '/components/forks', detail: 'Trail, enduro and downhill forks' },
          { label: 'Rear Shocks', href: '/components/shocks', detail: 'Air and coil shocks' },
          { label: 'Hydraulic Disc Brakes', href: '/components/brakes', detail: 'Brakes, rotors and pads' },
        ],
      },
      {
        heading: 'Drivetrain & Cockpit',
        links: [
          { label: 'Drivetrain & Groupsets', href: '/components/groupsets', detail: 'Mechanical and electronic shifting' },
          { label: 'Droppers & Cockpit', href: '/components/cockpit', detail: 'Bars, stems, grips and dropper posts' },
          { label: 'Flat & Clip Pedals', href: '/components/pedals', detail: 'Flat and clipless pedals' },
        ],
      },
      {
        heading: 'Wheels & Tyres',
        links: [
          { label: 'MTB Wheels & Wheelsets', href: '/components/wheels', detail: '29", 27.5" and mixed wheel sizes' },
          { label: 'Tyres & Tubeless', href: '/components/tyres', detail: 'Tyres, inserts and tubeless parts' },
          { label: 'All MTB Components', href: '/components', detail: 'Browse every component' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Components',
      title: 'Upgrade What You Ride',
      body: 'Suspension, brakes, drivetrain and wheels, with a workshop that can fit them.',
      href: '/components',
      cta: 'Shop Components',
      image: '/images/editorial/hero-trail-line.jpg',
      imageAlt: 'Mountain biker on a trail',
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
          { label: 'Full Face Helmets', href: '/helmets/full-face', detail: 'For bike park and downhill' },
          { label: 'Trail & Enduro Helmets', href: '/helmets/trail', detail: 'For trail and everyday riding' },
          { label: 'All Helmets & Protection', href: '/helmets', detail: 'Browse the full range' },
        ],
      },
      {
        heading: 'Armour & Optics',
        links: [
          { label: 'Knee & Elbow Pads', href: '/clothing/pads', detail: 'Flexible joint protection' },
          { label: 'Body Armour & Spine', href: '/clothing/body-armour', detail: 'Chest, back and spine protection' },
          { label: 'MTB Goggles', href: '/accessories/goggles', detail: 'Goggles and lenses' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Protection',
      title: 'Helmets & Armour',
      body: 'Choose protection to suit how and where you ride.',
      href: '/helmets',
      cta: 'Shop Protection',
      image: '/images/editorial/hero-trail-line.jpg',
      imageAlt: 'Mountain biker on a trail',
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
          { label: 'Waterproof Trail Jackets', href: '/clothing/jackets', detail: 'Shells for wet rides' },
          { label: 'MTB Pants & Shorts', href: '/clothing/shorts', detail: 'Riding shorts and trousers' },
          { label: 'Technical Riding Jerseys', href: '/clothing/jerseys', detail: 'Long and short sleeve' },
        ],
      },
      {
        heading: 'Footwear, Gloves & Layers',
        links: [
          { label: 'Flat Pedal & SPD Shoes', href: '/clothing/shoes', detail: 'Shoes for flat and clipless pedals' },
          { label: 'MTB Gloves', href: '/clothing/gloves', detail: 'Summer and winter gloves' },
          { label: 'Thermal & Base Layers', href: '/clothing/base-layers', detail: 'Layers for cold rides' },
          { label: 'All Trail Clothing', href: '/clothing', detail: 'Browse all riding kit' },
        ],
      },
    ],
    feature: {
      eyebrow: 'All-Weather Kit',
      title: 'Ride Through the Year',
      body: 'Jackets, layers, shoes and gloves for British weather.',
      href: '/clothing',
      cta: 'Shop Trail Clothing',
      image: '/images/editorial/hero-trail-line.jpg',
      imageAlt: 'Mountain biker on a trail',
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
          { label: 'Mudguards & Fenders', href: '/accessories/mudguards', detail: 'Front and rear guards' },
          { label: 'Tubeless & Repair Kits', href: '/accessories/tubeless', detail: 'Sealant, valves and plug tools' },
          { label: 'Trail Multi-tools & Pumps', href: '/accessories/tools', detail: 'Tools, pumps and inflators' },
        ],
      },
      {
        heading: 'Packs, Lights & Care',
        links: [
          { label: 'Hydration & Hip Packs', href: '/accessories/hydration', detail: 'Packs, bottles and tool wraps' },
          { label: 'High-Power Night Lights', href: '/accessories/lights', detail: 'Bar and helmet lights' },
          { label: 'Bike Wash & Workshop Lubes', href: '/accessories/cleaning', detail: 'Cleaners, degreasers and lubes' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Accessories',
      title: 'Ready for the Next Ride',
      body: 'Lights, tubeless spares, tools and cleaning kit.',
      href: '/accessories',
      cta: 'Shop Accessories',
      image: '/images/editorial/hero-trail-line.jpg',
      imageAlt: 'Mountain biker on a trail',
    },
  },
  {
    id: 'brands',
    label: 'Brands',
    href: '/brands',
    columns: [
      {
        heading: 'Components',
        links: [
          { label: 'Shimano', href: '/brands/shimano', detail: 'Drivetrain, brakes and pedals' },
          { label: 'DT Swiss', href: '/brands/dt-swiss', detail: 'Wheels and hubs' },
          { label: 'Renthal', href: '/brands/renthal', detail: 'Handlebars, stems and grips' },
          { label: 'All Brands', href: '/brands', detail: 'See every brand page' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Brands',
      title: 'Shop by Brand',
      body: 'Read about the brands we list and see their parts in the catalogue.',
      href: '/brands',
      cta: 'Browse Brands',
      image: '/images/editorial/components-detail.jpg',
      imageAlt: 'Close view of mountain bike components',
    },
  },
  {
    id: 'sale',
    label: 'Offers',
    href: '/sale',
    columns: [
      {
        heading: 'Offers',
        links: [
          { label: 'Bikes Offers', href: '/sale?cat=bikes', detail: 'Bike offers, when there are any' },
          { label: 'Components Offers', href: '/sale?cat=components', detail: 'Component offers, when there are any' },
          { label: 'Helmets & Armour Offers', href: '/sale?cat=helmets', detail: 'Protection offers, when there are any' },
          { label: 'Trail Clothing Offers', href: '/sale?cat=clothing', detail: 'Clothing offers, when there are any' },
          { label: 'View All Offers', href: '/sale', detail: 'Browse all current offers' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Offers',
      title: 'Current Offers',
      body: 'Every reduced item in the catalogue, in one place.',
      href: '/sale',
      cta: 'Explore Offers',
      image: '/images/editorial/riding-experience.jpg',
      imageAlt: 'Mountain biker on a trail',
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
          { label: 'Workshop Overview', href: '/services', detail: 'What we do and how it works' },
          { label: 'Service Plans', href: '/services/plans', detail: 'Compare what each service includes' },
          { label: 'Repairs & Maintenance', href: '/services/repairs', detail: 'Brakes, gears, wheels and more' },
          { label: 'Book a Workshop Service', href: '/services/workshop-booking', detail: 'Pick a slot or send a request' },
        ],
      },
      {
        heading: 'Mobile Service',
        links: [
          { label: 'Mobile Service', href: '/mobile-bike-shop', detail: 'Areas and current availability' },
        ],
      },
      {
        heading: 'Advice & Support',
        links: [
          { label: 'Sizing & Geometry Guide', href: '/info/advice', detail: 'Frame size and suspension travel' },
          { label: 'Delivery', href: '/legal/shipping-delivery', detail: 'Charges and what to expect' },
          { label: 'Returns', href: '/legal/returns-refunds', detail: 'Your rights and how to return' },
          { label: 'Contact Us', href: '/info/contact', detail: 'Ask the shop or workshop a question' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Workshop',
      title: 'Book Your Bike In',
      body: 'Servicing and repairs at our Chesterfield workshop.',
      href: '/services/workshop-booking',
      cta: 'Book a Service',
      image: '/images/login/supplier-workshop.jpg',
      imageAlt: 'Bike workshop bench and tools',
    },
  },
]
