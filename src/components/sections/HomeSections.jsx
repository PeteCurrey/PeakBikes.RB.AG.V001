"use client"

import React from 'react'
import { ArrowRight, Bike, MapPin, Package, Truck, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { Photo } from '@/components/ui/Photo'
import { ConceptLabel } from '@/components/ui/ConceptLabel'
import { MEDIA_REGISTRY } from '@/data/media'
import { useStorefrontCatalogue } from '@/context/StorefrontCatalogueContext.jsx'

/** Our own ALKOTA pictures: no supplier's brand imagery is used on the home page. */
const ALKOTA_STUDIO = { src: '/images/brands/alkota/project-01/project01-glacier-white-hero.jpg', alt: 'Full-suspension mountain bike in a studio', width: 1600, height: 900 }
const ALKOTA_ACTION = { src: '/images/brands/alkota/project-01/alkota-racing-hero-action.jpg', alt: 'Mountain biker descending a steep rocky trail', width: 1600, height: 900 }

const RIDING = [
  { title: 'Mountain Bikes', eyebrow: 'Ride the Peak', text: 'Trail, enduro and downhill bikes for rough ground and long descents.', href: '/bikes/mountain', media: MEDIA_REGISTRY.riderTrail },
  { title: 'Electric Mountain Bikes', eyebrow: 'Assisted climbing', text: 'Pedal-assist bikes for more climbing and longer loops.', href: '/bikes/electric', media: MEDIA_REGISTRY.heroMain },
  { title: 'Components & Upgrades', eyebrow: 'Hardware', text: 'Suspension, brakes, drivetrain and wheels.', href: '/components', media: MEDIA_REGISTRY.componentsDetail },
  { title: 'Clothing & Protection', eyebrow: 'Rider kit', text: 'Helmets, pads, waterproofs and riding shoes.', href: '/clothing', media: MEDIA_REGISTRY.ridingExperience },
  { title: 'Build Your Bike', eyebrow: 'Plan it', text: 'Choose a specification and check the parts against it.', href: '/builder', media: MEDIA_REGISTRY.supplierWorkshop },
]

const PLATFORMS = [
  { title: 'Trail & Enduro', eyebrow: 'Full suspension', text: 'Climb well, descend confidently and stay comfortable all day.', href: '/bikes/full-suspension', media: ALKOTA_STUDIO, wide: true },
  { title: 'Downhill & Gravity', eyebrow: 'Bike park and uplift', text: 'Long-travel bikes built for steep, fast, rocky tracks.', href: '/bikes/downhill', media: ALKOTA_ACTION, wide: true },
  { title: 'Electric Bikes', eyebrow: 'Pedal assist', text: 'Help on the climbs, so you can ride further.', href: '/bikes/electric', media: MEDIA_REGISTRY.heroTrailLine },
  { title: 'Hardtail MTBs', eyebrow: 'Front suspension', text: 'Simple, direct and easy to look after.', href: '/bikes/hardtail', media: MEDIA_REGISTRY.ridingExperience },
]

const OTHER_BIKES = [
  { label: 'Road bikes', href: '/bikes/road' },
  { label: 'Gravel bikes', href: '/bikes/gravel' },
  { label: "Kids' bikes", href: '/bikes/kids' },
  { label: 'Help me choose', href: '/bikes/finder' },
]

const EQUIPMENT = [
  { title: 'Suspension & Brakes', text: 'Forks, rear shocks, brakes and rotors.', href: '/components', cta: 'Explore components' },
  { title: 'Drivetrain & Wheels', text: 'Groupsets, wheelsets and tyres.', href: '/components/groupsets', cta: 'Drivetrain and wheels' },
  { title: 'Helmets & Protection', text: 'Full face and trail helmets, pads and goggles.', href: '/helmets', cta: 'Explore protection' },
  { title: 'Clothing & Accessories', text: 'Jackets, shoes, lights and bike care.', href: '/clothing', cta: 'Explore clothing' },
]

const GUIDES = [
  { eyebrow: 'Sizing and geometry', title: 'Frame sizing and reach guide', text: 'Understand reach, stack, standover and suspension travel before you choose a frame.', href: '/info/advice', media: MEDIA_REGISTRY.riderTrail },
  { eyebrow: 'Help me choose', title: 'Bike finder', text: 'Say how you ride and how tall you are, and see what suits you from the shop.', href: '/bikes/finder', media: MEDIA_REGISTRY.heroMain },
  { eyebrow: 'Delivery and returns', title: 'Before you order', text: 'What delivery costs, how long it takes and how to send something back.', href: '/legal/shipping-delivery', media: MEDIA_REGISTRY.componentsDetail },
]

function Heading({ eyebrow, title, href, linkText }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-line pb-6">
      <div>
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h2 className="title-section text-ink">{title}</h2>
      </div>
      {href && (
        <Link to={href} className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand underline-offset-4 hover:underline">
          {linkText} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}

function Cover({ media, sizes }) {
  return <Photo src={media.src} alt="" width={media.width} height={media.height} sizes={sizes} className="absolute inset-0 h-full w-full object-cover" />
}

/** A full-bleed picture with the words over it. */
function OverlayCard({ item, large = false }) {
  return (
    <Link to={item.href} className={`img-zoom group relative flex flex-col justify-end overflow-hidden rounded bg-night ${large ? 'min-h-[380px] p-6 sm:p-10 lg:h-full lg:min-h-[540px]' : 'min-h-[260px] p-6'}`}>
      <Cover media={item.media} sizes={large ? '(max-width: 1023px) 100vw, 50vw' : '(max-width: 639px) 100vw, 25vw'} />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night/95 via-night/55 to-night/10" />
      {item.media.isConceptVisualisation && <ConceptLabel className="right-3 top-3" />}
      <span className="relative">
        <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-sage">{item.eyebrow}</span>
        <span className={`mt-1.5 block font-light text-white ${large ? 'text-4xl lg:text-5xl' : 'text-2xl'}`}>{item.title}</span>
        <span className="mt-1.5 block max-w-lg text-sm text-on-dark sm:text-base">{item.text}</span>
      </span>
    </Link>
  )
}

export function RidingGrid() {
  const [feature, ...rest] = RIDING
  return (
    <section aria-label="Shop" className="border-b border-line bg-surface py-14 lg:py-24">
      <div className="wrap">
        <Heading eyebrow="Shop by riding discipline" title="Built for every trail" href="/shop" linkText="See everything" />
        <div className="grid gap-5 lg:grid-cols-2">
          <OverlayCard item={feature} large />
          <div className="grid gap-5 sm:grid-cols-2">
            {rest.map((item) => <OverlayCard key={item.title} item={item} />)}
          </div>
        </div>
      </div>
    </section>
  )
}

export function PlatformGrid() {
  return (
    <section aria-label="Bikes by type" className="border-b border-line bg-page py-14 lg:py-24">
      <div className="wrap">
        <Heading eyebrow="Find your kind of bike" title="Choose your platform" href="/bikes/all" linkText="View all bikes" />
        <div className="grid gap-6 md:grid-cols-6">
          {PLATFORMS.map((item) => (
            <Link key={item.title} to={item.href} className={`img-zoom group flex flex-col overflow-hidden rounded border border-line bg-surface transition-colors hover:border-ink ${item.wide ? 'md:col-span-3' : 'md:col-span-2'}`}>
              <span className="relative block aspect-[16/10] overflow-hidden bg-night">
                <Cover media={item.media} sizes={item.wide ? '(max-width: 767px) 100vw, 50vw' : '(max-width: 767px) 100vw, 33vw'} />
              </span>
              <span className="flex flex-1 flex-col p-6">
                <span className="eyebrow">{item.eyebrow}</span>
                <span className="mt-2 block text-2xl font-light text-ink group-hover:text-brand">{item.title}</span>
                <span className="mt-2 block text-base text-body">{item.text}</span>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand">Explore <ArrowRight size={14} /></span>
              </span>
            </Link>
          ))}
          <div className="flex flex-col rounded bg-night p-6 text-on-dark md:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-light">And the rest</p>
            <h3 className="mt-2 text-2xl font-light text-white">Road, gravel and kids</h3>
            <ul className="mt-4 divide-y divide-white/15 border-y border-white/15">
              {OTHER_BIKES.map((bike) => (
                <li key={bike.href}>
                  <Link to={bike.href} className="flex min-h-[52px] items-center justify-between text-base text-white hover:text-brand-pale">
                    {bike.label} <ArrowRight size={16} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

export function CatalogueSoon({ message }) {
  return (
    <section aria-label="Catalogue" className="border-b border-line bg-page py-14 text-center lg:py-20">
      <div className="wrap">
        <p className="eyebrow">Peak Bikes catalogue</p>
        <h2 className="title-section mt-2">Bikes and equipment preparing for launch</h2>
        <p className="mx-auto mt-4 max-w-2xl text-base text-body">{message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/services" className="btn btn-primary">Explore the workshop</Link>
          <Link to="/builder" className="btn btn-secondary">Plan a build</Link>
        </div>
      </div>
    </section>
  )
}

export function ComponentsBand() {
  const image = MEDIA_REGISTRY.componentsDetail
  return (
    <section aria-label="Components" className="relative flex min-h-[460px] items-center overflow-hidden bg-night lg:min-h-[600px]">
      <Cover media={image} sizes="100vw" />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-l from-night/95 via-night/70 to-night/20" />
      <div className="wrap relative py-16">
        <div className="ml-auto max-w-xl lg:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-light">Components and riding equipment</p>
          <h2 className="mt-3 text-4xl font-light text-white lg:text-5xl">Every detail matters.</h2>
          <p className="mt-4 text-base text-on-dark sm:text-lg">Suspension, brakes, wheels, helmets and trail clothing. Buy a part and, where we can fit it, add fitting in the same order.</p>
          <div className="mt-6 flex flex-wrap gap-3 lg:justify-end">
            <Link to="/components" className="btn btn-primary">Explore components</Link>
            <Link to="/helmets" className="btn btn-on-dark">Helmets and protection</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export function EquipmentCards() {
  return (
    <section aria-label="Equipment" className="border-b border-line bg-surface py-12 lg:py-16">
      <div className="wrap grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {EQUIPMENT.map((item) => (
          <Link key={item.title} to={item.href} className="group flex flex-col justify-between rounded border border-line bg-page p-6 transition-colors hover:border-brand hover:bg-surface">
            <span>
              <span className="block text-lg font-medium text-ink group-hover:text-brand">{item.title}</span>
              <span className="mt-2 block text-base text-body">{item.text}</span>
            </span>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">{item.cta} <ArrowRight size={14} /></span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function BuildBand() {
  const image = MEDIA_REGISTRY.ridingExperience
  return (
    <section aria-label="Bike builder" className="bg-night py-14 text-on-dark lg:py-20">
      <div className="wrap grid items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-light">Bike builder and compatibility</p>
          <h2 className="mt-3 text-4xl font-light text-white lg:text-5xl">Plan your custom build.</h2>
          <p className="mt-4 max-w-2xl text-base text-on-dark-soft">Set your riding style, budget and frame size, then check that the parts you want work together.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/builder" className="btn btn-primary">Open the bike builder</Link>
            <Link to="/bikes/finder" className="btn btn-on-dark">Find a ready-built bike</Link>
          </div>
        </div>
        <div className="relative aspect-[16/10] overflow-hidden rounded lg:col-span-5">
          <Cover media={image} sizes="(max-width: 1023px) 100vw, 40vw" />
        </div>
      </div>
    </section>
  )
}

export function MobileSection({ live }) {
  const van = MEDIA_REGISTRY.mobileVanProfile
  return (
    <section aria-label="Mobile service" className="border-b border-line bg-surface py-14 lg:py-20">
      <div className="wrap grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[16/10] overflow-hidden rounded">
          <Cover media={van} sizes="(max-width: 1023px) 100vw, 50vw" />
          <ConceptLabel />
        </div>
        <div>
          <p className="eyebrow flex items-center gap-2"><MapPin size={14} /> Peak Bikes Mobile</p>
          <h2 className="title-section mt-3">The workshop comes to your driveway.</h2>
          <p className="mt-4 max-w-lg text-base text-body">
            {live
              ? 'Mobile servicing at homes and workplaces around Chesterfield.'
              : 'We are preparing mobile servicing for homes and workplaces around Chesterfield. It is not taking bookings yet.'}
          </p>
          <Link to="/mobile-bike-shop" className="btn btn-secondary mt-6">
            <Truck size={16} /> {live ? 'See the mobile service' : 'Read about the mobile service'}
          </Link>
        </div>
      </div>
    </section>
  )
}

/**
 * A picture card. The picture is always there, so touch screens see it too; pointing at
 * the card or tabbing to it lifts the shade and shows more of the picture.
 */
function RevealCard({ to, media, eyebrow, title, text, cta, icon: Icon, tone = 'night' }) {
  const brand = tone === 'brand'
  return (
    <Link to={to} className={`group relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded p-7 lg:min-h-[440px] ${brand ? 'bg-brand-dark' : 'bg-night'}`}>
      <span className={`absolute inset-0 transition duration-700 ease-out motion-reduce:transition-none motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105 ${brand ? 'opacity-40 group-hover:opacity-90 group-focus-visible:opacity-90' : ''}`}>
        <Cover media={media} sizes="(max-width: 767px) 100vw, 33vw" />
      </span>
      <span aria-hidden="true" className={`absolute inset-0 bg-gradient-to-t ${brand ? 'from-brand-dark via-brand-dark/80 to-transparent' : 'from-night via-night/65 to-transparent'}`} />
      <span aria-hidden="true" className={`absolute inset-0 transition-opacity duration-500 group-hover:opacity-0 group-focus-visible:opacity-0 ${brand ? 'bg-brand-dark/30' : 'bg-night/15'}`} />
      {media.isConceptVisualisation && <ConceptLabel className="right-3 top-3" />}
      {Icon && (
        <span aria-hidden="true" className="absolute left-7 top-7 flex h-12 w-12 items-center justify-center rounded bg-white text-brand-dark">
          <Icon size={22} />
        </span>
      )}
      <span className="relative">
        {eyebrow && <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-sage">{eyebrow}</span>}
        <span className="mt-2 block text-2xl font-medium text-white">{title}</span>
        <span className="mt-2 block text-base text-on-dark">{text}</span>
        <span className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded border border-white/60 px-4 text-sm font-semibold text-white transition-colors group-hover:bg-white group-hover:text-ink group-focus-visible:bg-white group-focus-visible:text-ink">
          {cta} <ArrowRight size={14} />
        </span>
      </span>
    </Link>
  )
}

export function RiderResources() {
  return (
    <section aria-label="Advice and guides" className="bg-sage py-14 lg:py-24">
      <div className="wrap">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <p className="eyebrow mb-2 !text-brand-dark">Advice and guides</p>
            <h2 className="title-section text-ink">Rider resources</h2>
          </div>
          <Link to="/info/advice" className="btn btn-secondary">Sizing advice <ArrowRight size={16} /></Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {GUIDES.map((guide) => (
            <RevealCard key={guide.title} to={guide.href} media={guide.media} eyebrow={guide.eyebrow} title={guide.title} text={guide.text} cta="Read more" />
          ))}
        </div>
      </div>
    </section>
  )
}

export function WhyShop() {
  const { delivery } = useStorefrontCatalogue()
  const cards = [
    { icon: Wrench, title: 'A workshop behind the shop', text: 'Book a service or repair online. We ask before doing any extra work.', href: '/services', cta: 'Explore servicing', media: MEDIA_REGISTRY.staffOperations },
    { icon: Bike, title: 'Fit it for me', text: 'Buy a part and add fitting at our Chesterfield workshop in one basket.', href: '/components', cta: 'Shop components', media: MEDIA_REGISTRY.supplierWorkshop },
    {
      icon: Package,
      title: 'Delivery and returns',
      text: delivery?.freeFromGbp > 0 ? `Free delivery on small parcels from £${delivery.freeFromGbp}. Read the returns terms before you order.` : 'See delivery charges and returns terms before you order.',
      href: '/legal/shipping-delivery',
      cta: 'Delivery and returns',
      media: MEDIA_REGISTRY.ridingExperience,
    },
  ]
  return (
    <section aria-label="Why shop with us" className="bg-night py-14 lg:py-24">
      <div className="wrap">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-light">Our services</p>
          <h2 className="title-section mt-2 text-white">Why shop with Peak Bikes?</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {cards.map((card) => (
            <RevealCard key={card.title} tone="brand" to={card.href} media={card.media} icon={card.icon} title={card.title} text={card.text} cta={card.cta} />
          ))}
        </div>
      </div>
    </section>
  )
}

const FACTS = ['Chesterfield workshop', 'Book a service online', 'Prices shown online', 'Fitting added at checkout', 'Sizing advice before you buy']

/** A moving strip on screens that allow motion, and a still, wrapped list otherwise. */
export function Ribbon() {
  const list = (copy) => (
    <ul aria-hidden={copy || undefined} className={`flex shrink-0 items-center ${copy ? 'motion-reduce:hidden' : 'motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center'}`}>
      {FACTS.map((fact) => (
        <li key={fact} className="flex items-center gap-2 whitespace-nowrap px-8 text-xs font-semibold uppercase tracking-[0.16em] text-white">
          <Wrench size={14} aria-hidden="true" className="text-sage" /> {fact}
        </li>
      ))}
    </ul>
  )
  return (
    <section aria-label="At a glance" className="overflow-hidden bg-brand py-4">
      <div className="flex w-max motion-safe:animate-marquee motion-reduce:w-full">
        {list(false)}
        {list(true)}
      </div>
    </section>
  )
}
