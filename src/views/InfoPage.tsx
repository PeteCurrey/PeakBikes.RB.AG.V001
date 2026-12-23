import React from 'react'
import { ArrowRight, MapPin } from 'lucide-react'
import { ContactForm } from '@/components/info/ContactForm'
import { CONTACT_EMAIL, CONTACT_PHONE, TRADING_NAME, WORKSHOP_ADDRESS } from '@/config/facts'
import { Link } from '@/lib/next-link'

export const INFO_PAGES = {
  about: {
    title: 'About Peak Bikes',
    description: 'Peak Bikes is a bike shop and workshop in Chesterfield.',
    intro: 'A bike shop and a workshop, under one name in Chesterfield.',
  },
  contact: {
    title: 'Contact Us',
    description: 'Send a question to the Peak Bikes shop or workshop in Chesterfield.',
    intro: 'Ask about an order, a repair or which bike would suit you.',
  },
  help: {
    title: 'Help',
    description: 'Find help with Peak Bikes orders, delivery, returns, sizing and workshop bookings.',
    intro: 'Find the page you need, or send us a question.',
  },
  advice: {
    title: 'Mountain Bike Sizing Guide',
    description: 'Find a mountain bike frame size from your height, and learn what reach and frame angles change.',
    intro: 'Start with your height, then check the size chart for the bike you want. Every maker sizes frames differently.',
  },
} as const

export type InfoPageSlug = keyof typeof INFO_PAGES

export function isInfoPage(slug: string): slug is InfoPageSlug {
  return Object.hasOwn(INFO_PAGES, slug)
}

const CARD = 'rounded-[4px] border border-[#E5E5E2] bg-white p-6 sm:p-7'

const SIZES = [
  { size: 'Small', imperial: '5′2″ to 5′6″', metric: '157 to 168 cm', leg: '68 to 76 cm', reach: '435 to 450 mm' },
  { size: 'Medium', imperial: '5′6″ to 5′10″', metric: '168 to 178 cm', leg: '76 to 81 cm', reach: '455 to 470 mm' },
  { size: 'Large', imperial: '5′10″ to 6′2″', metric: '178 to 188 cm', leg: '81 to 86 cm', reach: '475 to 490 mm' },
  { size: 'Extra large', imperial: '6′2″ to 6′6″', metric: '188 to 198 cm', leg: '86 to 91 cm', reach: '495 to 515 mm' },
]

const GEOMETRY = [
  {
    title: 'Reach',
    text: 'Reach is the horizontal distance from the bottom bracket to the top of the head tube. It tells you how much room you have when you stand on the pedals.',
  },
  {
    title: 'Head tube angle',
    text: 'A slacker angle puts the front wheel further ahead of you and feels calmer on steep descents. A steeper angle turns more quickly.',
  },
  {
    title: 'Seat tube angle',
    text: 'A steeper seat tube moves you forward over the pedals, which helps keep the front wheel down on steep climbs.',
  },
]

const HELP_LINKS = [
  { title: 'Delivery', text: 'What it costs and what happens after you order.', href: '/legal/shipping-delivery' },
  { title: 'Returns and refunds', text: 'Send something back, or get a refund.', href: '/legal/returns-refunds' },
  { title: 'Faulty goods', text: 'Your rights if something breaks.', href: '/legal/warranty' },
  { title: 'Sizing guide', text: 'Find a frame size from your height.', href: '/info/advice' },
  { title: 'Book the workshop', text: 'Pick a slot or send us a request.', href: '/services/workshop-booking' },
  { title: 'Your account', text: 'See your orders, returns and bookings.', href: '/account' },
]

function LinkCard({ title, text, href }: { title: string; text: string; href: string }) {
  return (
    <Link to={href} className={`${CARD} group block transition-colors hover:border-[#4A6B4E]`}>
      <h2 className="flex items-center justify-between gap-3 text-lg font-medium">
        {title}
        <ArrowRight size={16} aria-hidden="true" className="text-[#4A6B4E]" />
      </h2>
      <p className="mt-2 text-base text-[#373B3E]">{text}</p>
    </Link>
  )
}

function Address() {
  return (
    <address className="flex items-start gap-3 text-base not-italic text-[#373B3E]">
      <MapPin size={18} aria-hidden="true" className="mt-1 shrink-0 text-[#4A6B4E]" />
      <span>
        {TRADING_NAME}
        <br />
        {WORKSHOP_ADDRESS.street}
        <br />
        {WORKSHOP_ADDRESS.city}
        <br />
        {WORKSHOP_ADDRESS.postcode}
      </span>
    </address>
  )
}

function About() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className={CARD}>
        <h2 className="text-xl font-medium">The shop</h2>
        <p className="mt-3 text-base leading-relaxed text-[#373B3E]">
          We sell bikes, components, clothing and accessories online. The size and stock shown on each product are the
          ones we check when you order.
        </p>
        <Link to="/bikes" className="mt-4 inline-block font-medium text-[#4A6B4E] underline underline-offset-4">
          Shop bikes
        </Link>
      </section>
      <section className={CARD}>
        <h2 className="text-xl font-medium">The workshop</h2>
        <p className="mt-3 text-base leading-relaxed text-[#373B3E]">
          We service and repair bikes in Chesterfield. Labour and parts are priced separately, and we ask for your
          approval before we do any extra work.
        </p>
        <Link
          to="/services"
          className="mt-4 inline-block font-medium text-[#4A6B4E] underline underline-offset-4"
        >
          See workshop services
        </Link>
      </section>
      <section className={CARD}>
        <h2 className="mb-3 text-xl font-medium">Where we are</h2>
        <Address />
        <Link to="/info/contact" className="mt-4 inline-block font-medium text-[#4A6B4E] underline underline-offset-4">
          Contact us
        </Link>
      </section>
    </div>
  )
}

function Contact() {
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className={`${CARD} lg:col-span-8`} aria-label="Send us a message">
        <ContactForm />
      </section>
      <aside className="space-y-6 lg:col-span-4">
        <div className={CARD}>
          <h2 className="mb-3 text-lg font-medium">Workshop address</h2>
          <Address />
          <p className="mt-4 text-base text-[#373B3E]">Please book before you bring a bike in.</p>
          <Link
            to="/services/workshop-booking"
            className="mt-3 inline-block font-medium text-[#4A6B4E] underline underline-offset-4"
          >
            Book a service
          </Link>
        </div>
        {(CONTACT_PHONE || CONTACT_EMAIL) && (
          <div className={CARD}>
            <h2 className="mb-3 text-lg font-medium">Phone and email</h2>
            {CONTACT_PHONE && <p>{CONTACT_PHONE}</p>}
            {CONTACT_EMAIL && <p>{CONTACT_EMAIL}</p>}
          </div>
        )}
      </aside>
    </div>
  )
}

function Help() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {HELP_LINKS.map((item) => (
        <LinkCard key={item.href} {...item} />
      ))}
      <LinkCard title="Ask us" text="Send a question to the shop or workshop." href="/info/contact" />
    </div>
  )
}

function Advice() {
  return (
    <div className="space-y-10">
      <section className={CARD}>
        <h2 className="text-xl font-medium">Frame size by height</h2>
        <p className="mt-2 text-base text-[#373B3E]">
          This is general guidance for adult mountain bikes. The maker’s own chart comes first.
        </p>
        <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Frame size table">
          <table className="w-full min-w-[620px] text-left text-base">
            <thead className="border-b border-[#17191B]/20 text-sm">
              <tr>
                {['Frame size', 'Height', 'Height (metric)', 'Inside leg', 'Typical reach'].map((h) => (
                  <th key={h} scope="col" className="py-3 pr-4 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E2] text-[#373B3E]">
              {SIZES.map((row) => (
                <tr key={row.size}>
                  <th scope="row" className="py-3 pr-4 font-medium text-[#17191B]">
                    {row.size}
                  </th>
                  <td className="py-3 pr-4">{row.imperial}</td>
                  <td className="py-3 pr-4">{row.metric}</td>
                  <td className="py-3 pr-4">{row.leg}</td>
                  <td className="py-3 pr-4">{row.reach}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5 text-base text-[#373B3E]">
          Between two sizes? The smaller frame is easier to move around. The larger one feels steadier at speed.
        </p>
      </section>

      <section>
        <h2 className="mb-5 text-xl font-medium">What the numbers mean</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {GEOMETRY.map((item) => (
            <div key={item.title} className={CARD}>
              <h3 className="text-lg font-medium">{item.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-[#373B3E]">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="text-base">
        Still not sure?{' '}
        <Link to="/info/contact" className="font-medium text-[#4A6B4E] underline underline-offset-4">
          Send us your height and the bike you are looking at
        </Link>
        .
      </p>
    </div>
  )
}

const CONTENT: Record<InfoPageSlug, () => React.ReactElement> = {
  about: About,
  contact: Contact,
  help: Help,
  advice: Advice,
}

export default function InfoPage({ slug }: { slug: InfoPageSlug }) {
  const { title, intro } = INFO_PAGES[slug]
  const Content = CONTENT[slug]

  return (
    <div className="min-h-screen bg-[#F7F7F5] pt-[var(--pb-nav-height,112px)] text-[#17191B]">
      <header className="border-b border-[#E5E5E2] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[#5C6063]">
            <Link to="/" className="underline-offset-2 hover:underline">
              Home
            </Link>{' '}
            / <span aria-current="page">{title}</span>
          </nav>
          <h1 className="text-3xl font-light tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-[#373B3E]">{intro}</p>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <Content />
      </div>
    </div>
  )
}
