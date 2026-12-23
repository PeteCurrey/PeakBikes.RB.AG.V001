import React from 'react'
import { Link } from '@/lib/next-link'
import { MEDIA_REGISTRY } from '@/data/media'
import { Photo } from '@/components/ui/Photo'

/** Home page hero. The shop and the workshop get equal space, size and position. */
export default function CinematicHero() {
  const image = MEDIA_REGISTRY.heroTrailLine
  return (
    <section
      aria-label="Welcome"
      className="relative mt-[var(--nav-height)] flex min-h-[540px] items-end overflow-hidden bg-night sm:min-h-[600px] lg:h-[calc(100svh-var(--nav-height))] lg:max-h-[820px]"
    >
      <Photo
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        className="absolute inset-0 h-full w-full object-cover object-[74%_center] sm:object-center"
        sizes="100vw"
        priority
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/40 to-night/10 lg:bg-gradient-to-r lg:from-night/85 lg:via-night/40 lg:to-transparent" />

      <div className="wrap relative pb-10 pt-40 sm:pb-16 lg:pb-20">
        <h1 className="title-hero max-w-3xl text-5xl text-white sm:text-7xl lg:text-8xl">Find your next line.</h1>
        <p className="mt-5 max-w-lg text-lg text-on-dark">
          A bike shop and a workshop in Chesterfield. Buy your bike and parts here, and have it looked after here.
        </p>
        <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
          <Link to="/bikes" className="btn min-h-[56px] bg-white text-base text-ink hover:bg-sage">
            Shop bikes and parts
          </Link>
          <Link to="/services/workshop-booking" className="btn btn-primary min-h-[56px] text-base">
            Book the workshop
          </Link>
        </div>
      </div>
    </section>
  )
}
