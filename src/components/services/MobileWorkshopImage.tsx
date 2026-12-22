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
    <figure className={`overflow-hidden rounded-[4px] border border-[#E5E5E2] bg-white ${className}`}>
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
        <figcaption className="border-t border-[#E5E5E2] bg-white px-4 py-2.5 text-[11px] font-medium text-[#373B3E] flex items-center justify-between gap-2">
          <span>{asset.title}</span>
          {asset.isConceptual && (
            <span className="text-[10px] uppercase tracking-[0.12em] text-[#74787B]">
              Concept Visualisation
            </span>
          )}
        </figcaption>
      )}
    </figure>
  )
}
