import type { Metadata } from 'next'
import React from 'react'
import { Link } from '@/lib/next-link'
import { ArrowRight } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Mobile Bike Shop FAQs | Peak Bikes Mobile',
  description:
    'Frequently asked questions about Peak Bikes Mobile servicing, coverage areas, pricing, parts, e-bikes, and workshop-only repairs.',
  alternates: { canonical: 'https://peakbikes.co.uk/mobile-bike-shop/faq' },
}

const MOBILE_FAQS = [
  {
    q: 'Where does Peak Bikes Mobile operate?',
    a: 'We currently cover confirmed postcodes across Chesterfield and North Derbyshire (S40, S41, S42, S43, S45) as well as Peak District edge zones (DE4 and DE45). You can verify your exact postcode on our Coverage Areas page.',
  },
  {
    q: 'What space do you need at my home or workplace?',
    a: 'A safe, flat area to park and set up a bike workstand—such as a residential driveway, quiet street bay, or workplace car park. You can include gate codes or parking instructions when booking.',
  },
  {
    q: 'Are replacement parts included in the service plan price?',
    a: 'No. Service plans cover mechanical labour and safety checks only. Replacement parts such as chains, cassettes, brake pads, tyres, cables, and tubeless sealant are quoted separately for your approval before fitting.',
  },
  {
    q: 'What repairs cannot be done by the mobile workshop?',
    a: 'Press-fit bottom bracket extraction, frame facing/chasing, full custom wheel builds, integrated internal-cockpit headset rebuilds, and specialist suspension damper rebuilds are carried out at our Chesterfield workshop.',
  },
  {
    q: 'Do you service electric bikes (e-bikes and e-MTBs)?',
    a: 'Yes, we provide mechanical servicing for e-bikes—including brakes, drivetrains, wheels, tyres, and torque checks. Proprietary motor electrical diagnostics or firmware updates are only offered where verified manufacturer tooling applies.',
  },
  {
    q: 'What is the difference between a Confirmed Appointment and a Booking Request?',
    a: 'If a live calendar slot is published and reserved during checkout, your appointment is confirmed immediately. If you request a custom date or no live slot is listed, your submission is logged as a Booking Request for our coordinator to confirm by email.',
  },
  {
    q: 'Can I cancel or reschedule my booking?',
    a: 'Yes. Signed-in customers can cancel or request a reschedule from My Account → Service Bookings, which automatically releases any reserved slot.',
  },
]

export default function MobileFaqPage() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: MOBILE_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-14 pb-24 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <header className="border-b border-white/10 pb-10 space-y-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-av-accent">
          Frequently Asked Questions
        </p>
        <h1 className="pb-title text-4xl sm:text-5xl text-av-ivory max-w-3xl">
          Peak Bikes Mobile FAQs
        </h1>
        <p className="text-sm sm:text-base text-av-mist max-w-2xl">
          Clear answers on coverage, parts, e-bike servicing, and appointment bookings.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {MOBILE_FAQS.map((item) => (
          <article
            key={item.q}
            className="rounded-[2px] border border-white/10 bg-[#111A2E]/70 p-7 space-y-3"
          >
            <h2 className="text-lg font-light text-av-ivory">{item.q}</h2>
            <p className="text-sm text-av-mist leading-relaxed">{item.a}</p>
          </article>
        ))}
      </div>

      <div className="pt-4">
        <Link
          href="/mobile-bike-shop/book"
          className="inline-flex items-center gap-2 rounded-[2px] bg-av-accent px-6 py-3.5 text-xs uppercase tracking-[0.14em] text-av-canvas hover:bg-pb-orange-bright transition-colors"
        >
          Book Your Mobile Service
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}
