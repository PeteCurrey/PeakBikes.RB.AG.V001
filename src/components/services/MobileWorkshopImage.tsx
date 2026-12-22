import React from 'react'
import Image from 'next/image'
import type { MobileWorkshopAsset } from '@/lib/services/mobile-media'

interface MobileWorkshopImageProps {
  asset: MobileWorkshopAsset
  priority?: boolean
  sizes?: string
  className?: string
  aspectClassName?: string
  showCaption?: boolean
}

export function MobileWorkshopImage({
  asset,
  priority = false,
  sizes = '(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 800px',
  className = '',
  aspectClassName = 'aspect-video',
  showCaption = false,
}: MobileWorkshopImageProps) {
  return (
    <figure className={`overflow-hidden rounded-[2px] border border-white/10 bg-[#060A14] ${className}`}>
      <div className={`relative w-full overflow-hidden ${aspectClassName}`}>
        <Image
          src={asset.src}
          alt={asset.alt}
          width={asset.width}
          height={asset.height}
          priority={priority}
          sizes={sizes}
          className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.02]"
        />
      </div>
      {showCaption && (
        <figcaption className="border-t border-white/10 bg-[#060A14]/90 px-4 py-2.5 text-[11px] font-light text-av-mist flex items-center justify-between gap-2">
          <span>{asset.title}</span>
          {asset.isConceptual && (
            <span className="text-[10px] uppercase tracking-[0.12em] text-av-graphite">
              Concept Visualisation
            </span>
          )}
        </figcaption>
      )}
    </figure>
  )
}
