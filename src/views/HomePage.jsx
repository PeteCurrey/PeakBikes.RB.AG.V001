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
import { EditorialImageCard } from '../components/editorial/EditorialImageCard'
import { EmptyCatalogueState } from '../components/ui/EmptyCatalogueState'
import { ScrollReveal } from '../components/motion/ScrollReveal'
import { useStorefrontCatalogue } from '../context/StorefrontCatalogueContext.jsx'
import { MEDIA_REGISTRY } from '../data/media'

const RIDING_DISCIPLINES = [
  {
    title: 'Mountain Bikes',
    eyebrow: 'Flagship Discipline',
    subtitle: 'Enduro, trail, and gravity platforms engineered for technical UK singletrack and alpine descents.',
    href: '/bikes/mountain',
    media: MEDIA_REGISTRY.riderTrail,
  },
  {
    title: 'Electric Mountain Bikes',
    eyebrow: 'Assisted Climbing',
    subtitle: 'High-torque trail e-MTB systems built for bigger elevation and longer backcountry loops.',
    href: '/bikes/electric',
    media: MEDIA_REGISTRY.heroMain,
  },
  {
    title: 'Components & Upgrades',
    eyebrow: 'Technical Hardware',
    subtitle: 'Suspension forks, 4-piston brakes, drivetrains, and wheelsets selected by mechanics.',
    href: '/components',
    media: MEDIA_REGISTRY.componentsDetail,
  },
  {
    title: 'Clothing & Protection',
    eyebrow: 'Rider Kit',
    subtitle: 'MIPS helmets, D3O impact armour, waterproof shells, and trail footwear.',
    href: '/clothing',
    media: MEDIA_REGISTRY.ridingExperience,
  },
  {
    title: 'Build Your Bike',
    eyebrow: 'Workshop Configured',
    subtitle: 'Configure your custom specification with verified frame and component compatibility.',
    href: '/builder',
    media: MEDIA_REGISTRY.supplierWorkshop,
  },
]

const MTB_CATEGORIES = [
  {
    title: 'Trail & Enduro',
    eyebrow: '140mm–170mm Full Suspension',
    description: 'Progressive linkage chassis tuned for technical climbs, steep descents, and all-day mountain riding.',
    href: '/bikes/full-suspension',
    media: MEDIA_REGISTRY.platformEnduro,
  },
  {
    title: 'Downhill & Gravity',
    eyebrow: '200mm Dual-Crown',
    description: 'Uplift-ready downhill platforms engineered for bike parks, rocky chutes, and high-speed stability.',
    href: '/bikes/downhill',
    media: MEDIA_REGISTRY.platformGravity,
  },
  {
    title: 'Electric Mountain Bikes',
    eyebrow: 'Bosch & Shimano Drive',
    description: 'Balanced e-MTB geometry combining full-power climb assistance with composed descending manners.',
    href: '/bikes/electric',
    media: MEDIA_REGISTRY.lifestyleEnvironment,
  },
  {
    title: 'Road & Gravel',
    eyebrow: 'Endurance & Bridleway',
    description: 'Drop-bar speed and mixed-surface versatility for Peak District lanes, climbs, and long-distance tracks.',
    href: '/bikes/gravel',
    media: MEDIA_REGISTRY.platformSantaCruz,
  },
  {
    title: "Kids' Cycling",
    eyebrow: '20"–26" Youth Sizing',
    description: 'Lightweight frames and proportional braking ergonomics designed to build young rider confidence.',
    href: '/bikes/kids',
    media: MEDIA_REGISTRY.platformFoxGravity,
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

      {/* 2. Shop by Riding Discipline — Asymmetrical Editorial Grid */}
      <section id="categories" className="py-16 sm:py-24 bg-white border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-6 border-b border-[#E5E5E2]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E] mb-2">
                Shop by Riding Discipline
              </p>
              <h2 className="text-3xl sm:text-5xl font-extralight tracking-tight text-[#17191B]">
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Dominant Feature Card */}
            <div className="lg:col-span-6">
              <EditorialImageCard
                variant="overlay-feature"
                eyebrow={RIDING_DISCIPLINES[0].eyebrow}
                title={RIDING_DISCIPLINES[0].title}
                description={RIDING_DISCIPLINES[0].subtitle}
                href={RIDING_DISCIPLINES[0].href}
                media={RIDING_DISCIPLINES[0].media}
                className="h-full"
              />
            </div>

            {/* Secondary 2x2 Large Landscape Grid */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {RIDING_DISCIPLINES.slice(1).map((cat) => (
                <EditorialImageCard
                  key={cat.title}
                  variant="overlay-landscape"
                  eyebrow={cat.eyebrow}
                  title={cat.title}
                  description={cat.subtitle}
                  href={cat.href}
                  media={cat.media}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Choose Your Platform — Split Editorial Rhythm */}
      <section className="py-16 sm:py-24 bg-[#F7F7F5] border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E5E2]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A6B4E] mb-2">
                Platform Architecture
              </p>
              <h2 className="text-3xl sm:text-5xl font-extralight tracking-tight text-[#17191B]">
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

          {/* Top Row: 2 Wide Split Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {MTB_CATEGORIES.slice(0, 2).map((item) => (
              <EditorialImageCard
                key={item.title}
                variant="split-editorial"
                eyebrow={item.eyebrow}
                title={item.title}
                description={item.description}
                href={item.href}
                media={item.media}
              />
            ))}
          </div>

          {/* Bottom Row: 3 Editorial Platform Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MTB_CATEGORIES.slice(2).map((item) => (
              <EditorialImageCard
                key={item.title}
                variant="split-editorial"
                eyebrow={item.eyebrow}
                title={item.title}
                description={item.description}
                href={item.href}
                media={item.media}
              />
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
