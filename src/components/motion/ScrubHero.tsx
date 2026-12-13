'use client'

import React, { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

interface ScrubHeroProps {
  posterSrc: string
  videoUrl?: string
  knownBytes?: number
  scrollHeightVh?: number
  title?: string
  kicker?: string
  subtitle?: string
  children?: React.ReactNode
}

async function loadHeroBlob(
  url: string,
  knownBytes: number,
  onProgress: (fraction: number) => void,
  signal: AbortSignal
) {
  const res = await fetch(url, { priority: 'low', signal } as RequestInit)
  if (!res.ok || !res.body) throw new Error(`Video fetch failed: ${res.status}`)

  const total = Number(res.headers.get('Content-Length')) || knownBytes
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let got = 0
  let last = 0

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    got += value.length
    const now = performance.now()
    if (now - last > 100) {
      last = now
      onProgress(Math.min(1, got / Math.max(1, total)))
    }
  }

  onProgress(1)
  return URL.createObjectURL(new Blob(chunks as BlobPart[], { type: 'video/mp4' }))
}

export function ScrubHero({
  posterSrc,
  videoUrl,
  knownBytes = 12_000_000,
  scrollHeightVh = 400,
  title = 'Peak Bikes',
  kicker = 'Precision Mountain Engineering',
  subtitle = 'Built for the descent. Tuned for the long climb.',
  children,
}: ScrubHeroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const progressRef = useRef(0)
  const [blobReady, setBlobReady] = useState(false)
  const [loadProgress, setLoadProgress] = useState(0)
  const [fallbackActive, setFallbackActive] = useState(!videoUrl)

  useEffect(() => {
    if (!videoUrl) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setFallbackActive(true)
      return
    }

    let revokedUrl: string | null = null
    const controller = new AbortController()
    let watchdog = setTimeout(() => controller.abort(), 20_000)

    const resetWatchdog = () => {
      clearTimeout(watchdog)
      watchdog = setTimeout(() => controller.abort(), 20_000)
    }

    loadHeroBlob(
      videoUrl,
      knownBytes,
      (fraction) => {
        resetWatchdog()
        setLoadProgress(fraction)
      },
      controller.signal
    )
      .then((objectUrl) => {
        clearTimeout(watchdog)
        revokedUrl = objectUrl
        const video = videoRef.current
        if (!video) return
        video.src = objectUrl
        video.load()
      })
      .catch(() => {
        clearTimeout(watchdog)
        setFallbackActive(true)
      })

    return () => {
      clearTimeout(watchdog)
      controller.abort()
      if (revokedUrl) URL.revokeObjectURL(revokedUrl)
    }
  }, [videoUrl, knownBytes])

  useGSAP(
    () => {
      const section = sectionRef.current
      const video = videoRef.current
      if (!section || !video) return

      let seekBusy = false
      let pending: number | null = null

      const requestSeek = (t: number) => {
        if (!video.duration || Number.isNaN(video.duration)) return
        if (seekBusy) {
          pending = t
          return
        }
        seekBusy = true
        video.currentTime = t
      }

      const handleSeeked = () => {
        seekBusy = false
        if (pending !== null) {
          const next = pending
          pending = null
          requestSeek(next)
        }
      }

      const handleError = () => {
        seekBusy = false
        pending = null
        setFallbackActive(true)
      }

      const handleCanPlay = () => {
        setBlobReady(true)
        requestSeek(progressRef.current * (video.duration || 0))
      }

      video.addEventListener('seeked', handleSeeked)
      video.addEventListener('error', handleError)
      video.addEventListener('canplay', handleCanPlay)

      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          progressRef.current = self.progress
          if (video.duration) {
            requestSeek(self.progress * video.duration)
          }
        },
      })

      return () => {
        video.removeEventListener('seeked', handleSeeked)
        video.removeEventListener('error', handleError)
        video.removeEventListener('canplay', handleCanPlay)
      }
    },
    { scope: sectionRef }
  )

  return (
    <section
      ref={sectionRef}
      className="relative w-full bg-av-abyss"
      style={{ height: videoUrl && !fallbackActive ? `${scrollHeightVh}vh` : '100svh' }}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Poster paints first */}
        <img
          src={posterSrc}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Scrub-encoded video (no src in markup until Blob loads) */}
        {videoUrl && !fallbackActive && (
          <video
            ref={videoRef}
            muted
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
            style={{
              opacity: blobReady ? 1 : 0,
              transform: 'translateZ(0)',
            }}
          />
        )}

        {/* Avorria Nocturne scrim for legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(6,10,20,0.92) 0%, rgba(6,10,20,0.35) 55%, rgba(6,10,20,0.45) 100%)',
          }}
        />

        {/* Hero Copy */}
        <div className="relative z-10 flex h-full max-w-[1440px] mx-auto flex-col justify-end px-6 pb-20 md:px-12">
          <p className="text-[13px] font-light uppercase tracking-[0.16em] text-av-graphite mb-4">
            {kicker}
          </p>
          <h1
            className="font-light text-av-ivory max-w-[14ch] mb-6"
            style={{
              fontWeight: 200,
              fontSize: 'clamp(3rem, 2rem + 4.6vw, 7.5rem)',
              lineHeight: 1.02,
              letterSpacing: '-0.025em',
            }}
          >
            {title}
          </h1>
          <p className="text-av-mist font-light max-w-[52ch] text-lg md:text-xl leading-relaxed">
            {subtitle}
          </p>
          {children}

          {/* Honest progress ring while Blob streams */}
          {videoUrl && !fallbackActive && !blobReady && (
            <div className="mt-8 flex items-center gap-3 text-xs uppercase tracking-[0.16em] text-av-mist">
              <span
                className="inline-block h-3 w-3 rounded-full border border-av-accent"
                style={{ opacity: Math.max(0.35, loadProgress) }}
              />
              <span>Loading film {Math.round(loadProgress * 100)}%</span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
