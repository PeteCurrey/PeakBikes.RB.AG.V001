import React from 'react'
import { getImageProps } from 'next/image'

interface PhotoProps {
  src: string
  alt: string
  /** How wide the picture is on screen, so a phone never downloads a desktop file. */
  sizes: string
  /** A different crop for phones. */
  mobileSrc?: string
  width?: number
  height?: number
  /** The main picture at the top of a page: loaded first, not when scrolled to. */
  priority?: boolean
  className?: string
  style?: React.CSSProperties
  onClick?: () => void
}

const storage = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()

/** Only our own files are resized. A supplier may host product photos anywhere, so those are shown as they are. */
export const canResize = (src: string) =>
  (src.startsWith('/') && !src.startsWith('//') && !src.startsWith('/api/')) || Boolean(storage && src.startsWith(`${storage}/storage/v1/object/public/`))

/** A photograph in a modern format at the right size. The class sets its shape on the page. */
export function Photo({ src, alt, sizes, mobileSrc, width = 1600, height = 1000, priority = false, className, style, onClick }: PhotoProps) {
  const loading = priority ? ('eager' as const) : ('lazy' as const)
  const shared = { alt, className, style, onClick, loading, fetchPriority: priority ? ('high' as const) : undefined, decoding: 'async' as const }
  if (!canResize(src)) return <img src={src} {...shared} alt={alt} />

  const { props } = getImageProps({ ...shared, src, sizes, width, height })
  if (!mobileSrc && !priority) return <img {...props} alt={alt} />
  const phone = mobileSrc && getImageProps({ alt: '', src: mobileSrc, sizes: '100vw', width: 900, height: 1200 }).props
  // Inside <picture>, React adds no preload hint. With one, every page that links here would download this photo too.
  return (
    <picture>
      {phone && <source media="(max-width: 767px)" srcSet={phone.srcSet} sizes="100vw" />}
      <img {...props} alt={alt} />
    </picture>
  )
}
