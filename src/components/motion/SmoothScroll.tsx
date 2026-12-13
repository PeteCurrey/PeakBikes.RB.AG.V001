'use client'

import { ReactLenis, type LenisRef } from 'lenis/react'
import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '@/lib/gsap'

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<LenisRef>(null)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    if (mq.matches) return

    const lenis = ref.current?.lenis
    lenis?.on('scroll', ScrollTrigger.update)

    const raf = (time: number) => lenis?.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    document.fonts?.ready.then(() => ScrollTrigger.refresh())

    return () => {
      gsap.ticker.remove(raf)
      lenis?.off('scroll', ScrollTrigger.update)
    }
  }, [])

  if (reducedMotion) {
    return <>{children}</>
  }

  return (
    <ReactLenis root ref={ref} options={{ autoRaf: false, lerp: 0.085, smoothWheel: true }}>
      {children}
    </ReactLenis>
  )
}
