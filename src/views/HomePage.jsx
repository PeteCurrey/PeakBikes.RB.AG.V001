"use client"

import React from 'react'
import { ArrowRight, Compass, Cpu, MapPin, ShieldCheck, Truck, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'
import CinematicHero from '../components/hero/CinematicHero.jsx'
import BrandBar from '../components/sections/BrandBar.jsx'
import EditorialBannerSection from '../components/sections/EditorialBannerSection'
import UspRibbon from '../components/sections/UspRibbon.jsx'
import FinanceBanner from '../components/sections/FinanceBanner.jsx'
import NewsletterBanner from '../components/sections/NewsletterBanner.jsx'
import { EditorialProductShowcase } from '../components/editorial/EditorialProductShowcase'
import { EmptyCatalogueState } from '../components/ui/EmptyCatalogueState'
import { ScrollReveal } from '../components/motion/ScrollReveal'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'
import { MEDIA_REGISTRY } from '../data/media'

const RIDING_DISCIPLINES = [
  {
    title: 'Mountain Bikes',
    subtitle: 'Enduro, trail & downhill platforms',
    href: '/bikes/mountain',
    media: MEDIA_REGISTRY.riderTrail,
  },
  {
    title: 'Road Bikes',
    subtitle: 'Endurance, climbing & aero geometry',
    href: '/bikes/road',
    media: MEDIA_REGISTRY.heroTrailLine,
  },
  {
    title: 'Gravel Bikes',
    subtitle: 'All-road & Peak District bridleways',
    href: '/bikes/gravel',
    media: MEDIA_REGISTRY.lifestyleEnvironment,
  },
  {
    title: 'Electric Bikes',
    subtitle: 'High-torque trail e-MTB systems',
    href: '/bikes/electric',
    media: MEDIA_REGISTRY.heroMain,
  },
  {
    title: "Kids' Bikes",
    subtitle: 'Youth trail & progression sizing',
    href: '/bikes/kids',
    media: MEDIA_REGISTRY.ridingExperience,
  },
]

const MTB_CATEGORIES = [
  {
    title: 'Full Suspension',
    eyebrow: '140mm–170mm Travel',
    description: 'Progressive linkage platforms built for technical descents, bike parks, and all-day mountain epics.',
    href: '/bikes/full-suspension',
    image: '/images/brands/alkota/project-01/project01-glacier-white-hero.jpg',
  },
  {
    title: 'Hardtail MTBs',
    eyebrow: '120mm–140mm Travel',
    description: 'Direct trail feedback, lower maintenance, and responsive handling for year-round UK singletrack.',
    href: '/bikes/hardtail',
    image: '/images/login/rider-trail.jpg',
  },
  {
    title: 'Downhill & Gravity',
    eyebrow: '200mm Dual-Crown',
    description: 'Uplift-ready chassis geometry engineered for steep chutes, timed runs, and high-speed stability.',
    href: '/bikes/downhill',
    image: '/images/brands/alkota/project-01/alkota-racing-hero-action.jpg',
  },
  {
    title: 'Dirt Jump & 4X',
    eyebrow: '26" Pumptrack',
    description: 'Short-chainstay alloy frames built for pumptracks, dirt jumps, and skatepark sessions.',
    href: '/bikes/dirt-jump',
    image: '/images/editorial/hero-trail-line.jpg',
  },
]

const EQUIPMENT_DISCOVERY = [
  {
    title: 'Suspension & Brakes',
    description: 'Forks, rear shocks, 4-piston calipers, and oversized rotors.',
    href: '/components',
    cta: 'Explore Components',
  },
  {
    title: 'Drivetrains & Wheels',
    description: '12-speed groupsets, carbon & alloy wheelsets, and tubeless tyres.',
    href: '/components/groupsets',
    cta: 'Drivetrain & Wheels',
  },
  {
    title: 'Helmets & Protection',
    description: 'Full-face, open-face trail helmets, D3O pads, and eyewear.',
    href: '/helmets',
    cta: 'Explore Protection',
  },
  {
    title: 'Apparel & Accessories',
    description: 'Waterproof trail jackets, flat-pedal shoes, lights, and workshop care.',
    href: '/clothing',
    cta: 'Explore Clothing',
  },
]

const TECHNICAL_GUIDES = [
  {
    eyebrow: 'Sizing & Geometry',
    title: 'Frame Sizing & Reach Guide',
    description: 'Understand reach, stack, standover, and suspension travel before choosing your next frame.',
    href: '/info/advice',
  },
  {
    eyebrow: 'Flexible Ownership',
    title: '0% APR Finance & Cycle to Work',
    description: 'Explore monthly finance illustrations and employer Cycle to Work scheme savings.',
    href: '/info/finance',
  },
  {
    eyebrow: 'Delivery & Care',
    title: 'UK Delivery & Workshop Inspection',
    description: 'Free UK delivery on orders over £50 and 42-point pre-delivery workshop preparation.',
    href: '/info/delivery',
  },
]

export default function HomePage() {
  const { products } = useStorefrontCatalogue()
  const publishedBikes = products.slice(0, 5)

  return (
    <div className="bg-[#F7F7F5] text-[#17191B]">
      {/* 1. Premium Peak Bikes Hero Experience */}
      <CinematicHero />

      {/* 2. Shop by Riding Discipline */}
      <section id="categories" className="py-16 sm:py-20 bg-white border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A6B4E] mb-1.5">
                Shop by Riding Discipline
              </p>
              <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#17191B]">
                Built for Every Trail
              </h2>
            </div>
            <Link
              to="/bikes"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] hover:text-[#4A6B4E] transition-colors"
            >
              Explore Bikes Hub <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {RIDING_DISCIPLINES.map((cat) => (
              <Link
                key={cat.title}
                to={cat.href}
                className="group relative aspect-[4/5] overflow-hidden rounded-[4px] bg-[#17191B] flex flex-col justify-end p-5"
              >
                <img
                  src={cat.media.src}
                  alt={cat.media.alt}
                  width={cat.media.width}
                  height={cat.media.height}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 group-hover:opacity-90 transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#17191B]/90 via-[#17191B]/30 to-transparent" />
                <div className="relative z-10">
                  <h3 className="text-lg font-light text-white group-hover:text-[#739376] transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-[#E5E5E2]/85 mt-1 leading-relaxed">{cat.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Mountain Bike Categories */}
      <section className="py-16 sm:py-20 bg-[#F7F7F5] border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A6B4E] mb-1.5">
                Mountain Bike Categories
              </p>
              <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#17191B]">
                Choose Your Platform
              </h2>
            </div>
            <Link
              to="/bikes/all"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] hover:text-[#4A6B4E] transition-colors"
            >
              View All Bikes Catalogue <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {MTB_CATEGORIES.map((item) => (
              <Link
                key={item.title}
                to={item.href}
                className="group relative overflow-hidden bg-white border border-[#E5E5E2] rounded-[4px] p-6 flex flex-col justify-between hover:border-[#4A6B4E] transition-colors min-h-[240px]"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-15 group-hover:opacity-35 group-hover:scale-105 transition-all duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-white/95 via-white/80 to-white/60 group-hover:from-white/90 group-hover:via-white/65 group-hover:to-white/40 transition-all duration-500"
                />
                <div className="relative z-10">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4A6B4E] mb-2">
                    {item.eyebrow}
                  </p>
                  <h3 className="text-xl font-light text-[#17191B] group-hover:text-[#4A6B4E] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#373B3E] leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <span className="relative z-10 mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] group-hover:text-[#4A6B4E]">
                  Explore <ArrowRight size={13} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Live Published Catalogue Showcase — strictly empty-state when 0 products are published */}
      {publishedBikes.length > 0 ? (
        <div className="bg-[#0A1020] text-[#F2EEE6]">
          <EditorialProductShowcase
            products={publishedBikes}
            eyebrow="Live Published Catalogue"
            heading="Available Builds"
            subheading="Published bikes currently available for UK dispatch or Chesterfield workshop collection."
            viewAllHref="/bikes/all"
            viewAllLabel="View Full Catalogue"
          />
        </div>
      ) : (
        <EmptyCatalogueState
          theme="light"
          eyebrow="Peak Bikes Catalogue"
          heading="Bikes & Equipment Preparing for Launch"
          message="Our online product catalogue is currently being prepared by our Chesterfield workshop team. In the meantime, explore our riding disciplines, plan a build brief, or book workshop and mobile servicing."
        />
      )}

      {/* 4. Components & Riding Equipment Discovery */}
      <EditorialBannerSection
        eyebrow="Components & Riding Equipment"
        headline="Every Detail Matters."
        copy="Performance starts with the components you trust — suspension, brakes, wheels, helmets, and trail-proven apparel."
        image={MEDIA_REGISTRY.componentsDetail.src}
        imageAlt={MEDIA_REGISTRY.componentsDetail.alt}
        objectPosition="object-center"
        align="right"
        ctas={[
          { label: 'Explore Components', href: '/components', variant: 'primary' },
          { label: 'Helmets & Protection', href: '/helmets', variant: 'outline' },
        ]}
      />

      <section className="py-12 sm:py-16 bg-white border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {EQUIPMENT_DISCOVERY.map((item) => (
              <Link
                key={item.title}
                to={item.href}
                className="group rounded-[4px] border border-[#E5E5E2] bg-[#F7F7F5] p-6 flex flex-col justify-between hover:border-[#4A6B4E] hover:bg-white transition-colors"
              >
                <div>
                  <h3 className="text-lg font-light text-[#17191B] group-hover:text-[#4A6B4E] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#373B3E] leading-relaxed">{item.description}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A6B4E]">
                  {item.cta} <ArrowRight size={13} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Manufacturer Directory */}
      <BrandBar />

      {/* 6. AI Bike Builder Introduction */}
      <section className="py-16 sm:py-20 bg-[#0A1020] text-[#F2EEE6] border-y border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-[3px] border border-[#739376]/40 bg-[#739376]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#739376]">
              <Cpu size={13} />
              <span>AI Bike Builder &amp; Compatibility</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extralight tracking-tight text-white leading-tight">
              Plan Your Custom Build Brief.
            </h2>
            <p className="text-base font-light text-[#A9B2C3] leading-relaxed max-w-2xl">
              Use our interactive AI Bike Builder to define your riding discipline, target budget, frame sizing, and component compatibility requirements. As live catalogue stock is published, your saved brief pairs directly with compatible builds.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/builder"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#739376] hover:bg-[#87A88A] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1020] transition-colors"
              >
                Open AI Bike Builder <ArrowRight size={14} />
              </Link>
              <Link
                to="/info/advice"
                className="inline-flex items-center gap-2 rounded-[4px] border border-white/20 hover:border-[#739376] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F2EEE6] transition-colors"
              >
                Sizing &amp; Geometry Guide
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-[4px] border border-white/10 aspect-[16/10] bg-[#111A2E]">
              <img
                src={MEDIA_REGISTRY.ridingExperience.src}
                alt={MEDIA_REGISTRY.ridingExperience.alt}
                width={MEDIA_REGISTRY.ridingExperience.width}
                height={MEDIA_REGISTRY.ridingExperience.height}
                loading="lazy"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A1020]/80 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* 7. Chesterfield Workshop */}
      <EditorialBannerSection
        eyebrow="Chesterfield Workshop"
        headline="Expertise Behind Every Ride."
        copy="From routine safety checks to full suspension servicing and custom wheel builds, our Chesterfield workshop keeps your bike dialled."
        image={MEDIA_REGISTRY.workshopHero.src}
        imageAlt={MEDIA_REGISTRY.workshopHero.alt}
        objectPosition="object-center"
        align="left"
        ctas={[
          { label: 'Explore Workshop Services', href: '/services', variant: 'primary' },
          { label: 'Request Workshop Booking', href: '/services/workshop-booking', variant: 'outline' },
        ]}
      />

      {/* 8. Peak Bikes Mobile */}
      <section className="py-16 sm:py-20 bg-white border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-[4px] border border-[#E5E5E2] aspect-[16/10] bg-[#17191B]">
              <img
                src={MEDIA_REGISTRY.mobileVanProfile.src}
                alt={MEDIA_REGISTRY.mobileVanProfile.alt}
                width={MEDIA_REGISTRY.mobileVanProfile.width}
                height={MEDIA_REGISTRY.mobileVanProfile.height}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 rounded-[2px] bg-[#17191B]/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#E5E5E2]">
                Service Concept Visualisation
              </span>
            </div>
          </div>
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#4A6B4E]">
              <MapPin size={14} />
              <span>Peak Bikes Mobile · S40–S45, DE4 &amp; DE45</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
              The Workshop Comes to Your Driveway.
            </h2>
            <p className="text-base text-[#373B3E] leading-relaxed">
              Book mobile servicing at your home or workplace across Chesterfield and the Peak District. Check your postcode coverage and submit a booking request in minutes.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/mobile-bike-shop"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#17191B] hover:bg-[#4A6B4E] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors"
              >
                <Truck size={14} /> Explore Peak Bikes Mobile
              </Link>
              <Link
                to="/mobile-bike-shop/areas"
                className="inline-flex items-center gap-2 rounded-[4px] border border-[#17191B]/25 hover:border-[#4A6B4E] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#17191B] hover:text-[#4A6B4E] transition-colors"
              >
                Check Postcode Coverage
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Technical Advice, Finance & Riding Guides */}
      <section className="py-16 sm:py-20 bg-[#F7F7F5] border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A6B4E] mb-1.5">
                Technical Advice &amp; Riding Guides
              </p>
              <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#17191B]">
                Rider Resources
              </h2>
            </div>
            <Link
              to="/info/advice"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] hover:text-[#4A6B4E] transition-colors"
            >
              All Advice &amp; Guides <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TECHNICAL_GUIDES.map((guide) => (
              <Link
                key={guide.title}
                to={guide.href}
                className="group bg-white border border-[#E5E5E2] rounded-[4px] p-7 flex flex-col justify-between hover:border-[#4A6B4E] transition-colors"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4A6B4E] mb-2">
                    {guide.eyebrow}
                  </p>
                  <h3 className="text-xl font-light text-[#17191B] group-hover:text-[#4A6B4E] transition-colors">
                    {guide.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#373B3E] leading-relaxed">
                    {guide.description}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#17191B] group-hover:text-[#4A6B4E]">
                  Read Guide <ArrowRight size={13} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ScrollReveal>
        <FinanceBanner />
      </ScrollReveal>

      <ScrollReveal>
        <UspRibbon />
      </ScrollReveal>

      {/* 10. Customer Newsletter */}
      <ScrollReveal>
        <NewsletterBanner />
      </ScrollReveal>
    </div>
  )
}
