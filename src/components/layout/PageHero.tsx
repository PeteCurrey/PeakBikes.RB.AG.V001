import React from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from '@/lib/next-link'
import { Photo } from '@/components/ui/Photo'
import { ConceptLabel } from '@/components/ui/ConceptLabel'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd } from '@/lib/storefront/structured-data'

export interface Crumb {
  label: string
  href?: string
}

export interface HeroImage {
  src: string
  mobileSrc?: string | null
  alt: string
  position?: string | null
  concept?: boolean
}

export function Breadcrumbs({ items, onDark = false }: { items: Crumb[]; onDark?: boolean }) {
  return (
    <nav aria-label="Breadcrumb">
      <JsonLd data={breadcrumbJsonLd(items)} />
      <ol className={`flex items-center gap-1.5 whitespace-nowrap text-sm ${onDark ? 'text-on-dark-soft' : 'text-muted'}`}>
        {items.map((item, index) => (
          // One line on a phone: the page above and this one. A second line made the page jump as the font loaded.
          <li key={item.label} className={`items-center gap-1.5 ${index < items.length - 2 ? 'hidden sm:flex' : 'flex'} ${item.href ? '' : 'min-w-0'}`}>
            {index > 0 && <ChevronRight size={14} aria-hidden="true" className={`shrink-0 ${index === items.length - 2 ? 'hidden sm:block' : ''}`} />}
            {item.href ? (
              <Link href={item.href} className="py-1 underline-offset-4 hover:underline">{item.label}</Link>
            ) : (
              <span aria-current="page" className={`truncate py-1 ${onDark ? 'text-white' : 'text-ink'}`}>{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/**
 * The top of every shop and workshop page. With a photograph it is a dark
 * feature; without one it is plain type on white. Use a photograph only when it
 * shows what the page is about.
 */
export function PageHero({
  title,
  intro,
  crumbs,
  image,
  children,
  offset = true,
}: {
  title: string
  intro?: React.ReactNode
  crumbs?: Crumb[]
  image?: HeroImage | null
  children?: React.ReactNode
  /** False when a parent layout already leaves room for the fixed header. */
  offset?: boolean
}) {
  const top = offset ? 'mt-[var(--nav-height)]' : ''
  if (!image) {
    return (
      <section className={`${top} border-b border-line bg-surface`}>
        <div className="wrap py-8 lg:py-14">
          {crumbs && <Breadcrumbs items={crumbs} />}
          <h1 className="title-section mt-4 max-w-4xl text-ink">{title}</h1>
          {intro && <div className="mt-3 max-w-2xl text-lg text-body">{intro}</div>}
          {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
        </div>
      </section>
    )
  }

  return (
    <section className={`${top} relative flex min-h-[440px] flex-col overflow-hidden bg-night lg:min-h-[560px]`}>
      <Photo
        src={image.src}
        mobileSrc={image.mobileSrc}
        alt={image.alt}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: image.position || 'center' }}
        sizes="100vw"
        priority
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/55 to-night/50 lg:bg-gradient-to-r lg:from-night/90 lg:via-night/60 lg:to-night/10" />
      {image.concept && <ConceptLabel className="right-4 top-4" />}
      <div className="wrap relative pt-6 lg:pt-8">{crumbs && <Breadcrumbs items={crumbs} onDark />}</div>
      <div className="wrap relative mt-auto pb-10 pt-16 lg:pb-16">
        <h1 className="title-hero max-w-4xl text-4xl text-white sm:text-6xl lg:text-7xl">{title}</h1>
        {intro && <div className="mt-4 max-w-2xl text-lg text-on-dark">{intro}</div>}
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  )
}
