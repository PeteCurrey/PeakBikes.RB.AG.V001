'use client'

import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Photo } from '@/components/ui/Photo'

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  if (images.length === 0) {
    return <div className="flex aspect-[4/3] items-center justify-center rounded border border-line bg-surface text-base text-muted">We have no photo of this yet</div>
  }
  const show = (next: number) => { setIndex((next + images.length) % images.length); setZoomed(false) }
  const arrow = 'flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-surface hover:bg-sunken'

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Look closer at ${name}`} className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded border border-line bg-surface">
        <Photo src={images[index]} alt={name} className="h-full w-full object-contain" sizes="(max-width: 1023px) 100vw, 50vw" priority />
        <span className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface/95 text-ink" aria-hidden="true"><ZoomIn size={18} /></span>
      </button>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {images.map((image, i) => (
            <button key={image} type="button" onClick={() => show(i)} aria-label={`Show photo ${i + 1} of ${images.length}`} aria-pressed={index === i}
              className={`aspect-[4/3] overflow-hidden rounded border-2 bg-surface ${index === i ? 'border-brand' : 'border-line hover:border-ink'}`}>
              <Photo src={image} alt="" className="h-full w-full object-cover" sizes="96px" />
            </button>
          ))}
        </div>
      )}
      {open && (
        <Modal label={`Photos of ${name}`} placement="full" onClose={() => { setOpen(false); setZoomed(false) }}>
          <div className="flex h-dvh flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-2">
              <p className="text-base text-body" aria-live="polite">{images.length > 1 ? `Photo ${index + 1} of ${images.length}` : name}</p>
              <div className="flex gap-1">
                <button type="button" onClick={() => setZoomed(!zoomed)} aria-pressed={zoomed} aria-label="Zoom in" className="flex h-11 w-11 items-center justify-center rounded hover:bg-sunken">{zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}</button>
                <button type="button" onClick={() => { setOpen(false); setZoomed(false) }} aria-label="Close photos" className="flex h-11 w-11 items-center justify-center rounded hover:bg-sunken"><X size={22} /></button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-auto" tabIndex={0} role="group" aria-label="Photo">
              <img src={images[index]} alt={name} onClick={() => setZoomed(!zoomed)} className={zoomed ? 'w-[250%] max-w-none cursor-zoom-out' : 'h-full w-full cursor-zoom-in object-contain'} />
            </div>
            {images.length > 1 && (
              <div className="flex justify-center gap-3 border-t border-line py-3">
                <button type="button" onClick={() => show(index - 1)} aria-label="Previous photo" className={arrow}><ChevronLeft size={20} /></button>
                <button type="button" onClick={() => show(index + 1)} aria-label="Next photo" className={arrow}><ChevronRight size={20} /></button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
