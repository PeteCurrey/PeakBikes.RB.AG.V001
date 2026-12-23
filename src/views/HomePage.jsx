"use client"

import React from 'react'
import { ArrowRight, Compass, Cpu, MapPin, ShieldCheck, Truck, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'
import CinematicHero from '../components/hero/CinematicHero.jsx'
import BrandBar from '../components/sections/BrandBar.jsx'
import EditorialBannerSection from '../components/sections/EditorialBannerSection'
import UspRibbon from '../components/sections/UspRibbon.jsx'
import ServicesBanner from '../components/sections/ServicesBanner.jsx'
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
    eyebrow: 'Trail, Enduro & Gravity',
    subtitle: 'Full suspension, hardtail and downhill bikes.',
    href: '/bikes/mountain',
    media: MEDIA_REGISTRY.riderTrail,
  },
  {
    title: 'Electric Mountain Bikes',
    eyebrow: 'Assisted Climbing',
    subtitle: 'Pedal-assist bikes for longer rides and bigger climbs.',
    href: '/bikes/electric',
    media: MEDIA_REGISTRY.heroMain,
  },
  {
    title: 'Components & Upgrades',
    eyebrow: 'Technical Hardware',
    subtitle: 'Forks, brakes, drivetrain parts and wheels.',
    href: '/components',
    media: MEDIA_REGISTRY.componentsDetail,
  },
  {
    title: 'Clothing & Protection',
    eyebrow: 'Rider Kit',
    subtitle: 'Helmets, pads, waterproofs and riding shoes.',
    href: '/clothing',
    media: MEDIA_REGISTRY.ridingExperience,
  },
  {
    title: 'Build Your Bike',
    eyebrow: 'Bike Builder',
    subtitle: 'Plan a bike and see which parts match and which need checking.',
    href: '/builder',
    media: MEDIA_REGISTRY.supplierWorkshop,
  },
]

const MTB_CATEGORIES = [
  {
    title: 'Trail & Enduro',
    eyebrow: 'Full Suspension',
    description: 'For technical climbs, steep descents and long mountain days.',
    href: '/bikes/full-suspension',
    media: MEDIA_REGISTRY.platformEnduro,
  },
  {
    title: 'Downhill & Gravity',
    eyebrow: 'Bike Park & Uplift',
    description: 'Long-travel bikes for bike parks and uplift days.',
    href: '/bikes/downhill',
    media: MEDIA_REGISTRY.platformGravity,
  },
  {
    title: 'Electric Mountain Bikes',
    eyebrow: 'Pedal Assist',
    description: 'A motor adds to your own effort on the climbs.',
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
    description: 'Bikes sized for young riders, with controls that they can reach.',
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
    description: 'Gears, wheels and tyres.',
    href: '/components/groupsets',
    cta: 'Drivetrain & Wheels',
  },
  {
    title: 'Helmets & Protection',
    description: 'Full-face and trail helmets, pads and eyewear.',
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
    eyebrow: 'Delivery',
    title: 'What Delivery Costs',
    description: 'Free on orders of £50 or more, and £4.99 below that.',
    href: '/legal/shipping-delivery',
  },
  {
    eyebrow: 'Returns',
    title: 'Returns and Refunds',
    description: 'How to send something back, and your rights if it is faulty.',
    href: '/legal/returns-refunds',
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

      {/* In the Catalogue Showcase — strictly empty-state when 0 products are published */}
      {publishedBikes.length > 0 ? (
        <div className="bg-[#0A1020] text-[#F2EEE6]">
          <EditorialProductShowcase
            products={publishedBikes}
            eyebrow="In the Catalogue"
            heading="Available Builds"
            subheading="Bikes and kit you can order online now."
            viewAllHref="/bikes/all"
            viewAllLabel="View Full Catalogue"
          />
        </div>
      ) : (
        <EmptyCatalogueState
          theme="light"
          eyebrow="Peak Bikes Catalogue"
          heading="Our Online Shop Opens Soon"
          message="There is nothing to order online yet. You can still book our Chesterfield workshop."
        />
      )}

      {/* 4. Components & Riding Equipment Discovery */}
      <EditorialBannerSection
        eyebrow="Components & Riding Equipment"
        headline="Every Detail Matters."
        copy="Suspension, brakes, wheels, helmets and riding clothes."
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

      {/* 6. Bike Builder */}
      <section className="py-16 sm:py-20 bg-[#0A1020] text-[#F2EEE6] border-y border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-[3px] border border-[#739376]/40 bg-[#739376]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#739376]">
              <Cpu size={13} />
              <span>Bike Builder</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extralight tracking-tight text-white leading-tight">
              Plan Your Bike.
            </h2>
            <p className="text-base font-light text-[#A9B2C3] leading-relaxed max-w-2xl">
              Set your budget and riding style, then choose a bike and parts from our catalogue. The builder compares their specifications and shows what still needs checking.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/builder"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#739376] hover:bg-[#87A88A] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1020] transition-colors"
              >
                Open the Bike Builder <ArrowRight size={14} />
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
        headline="Servicing and Repairs in Chesterfield."
        copy="From a quick adjustment to a complete strip and rebuild. Labour and parts are priced separately, and we ask before we do extra work."
        image={MEDIA_REGISTRY.workshopHero.src}
        imageAlt={MEDIA_REGISTRY.workshopHero.alt}
        objectPosition="object-center"
        align="left"
        ctas={[
          { label: 'Explore Workshop Services', href: '/services', variant: 'primary' },
          { label: 'Book a Service', href: '/services/workshop-booking', variant: 'outline' },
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
              <span>Mobile Service</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-light tracking-tight text-[#17191B]">
              Servicing Where You Are.
            </h2>
            <p className="text-base text-[#373B3E] leading-relaxed">
              Our mobile service is for homes and workplaces around Chesterfield. See which areas it covers and whether bookings are open.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/mobile-bike-shop"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#17191B] hover:bg-[#4A6B4E] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors"
              >
                <Truck size={14} /> See the Mobile Service
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Guides */}
      <section className="py-16 sm:py-20 bg-[#F7F7F5] border-b border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A6B4E] mb-1.5">
                Help and Guides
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
        <ServicesBanner />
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
