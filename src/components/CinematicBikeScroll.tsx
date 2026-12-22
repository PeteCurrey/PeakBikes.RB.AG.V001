'use client'

import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ArrowRight, Compass, RefreshCw, SlidersHorizontal, Wrench } from 'lucide-react'
import { Link } from '@/lib/next-link'

const STAGES = [
  { id: 'intro', label: '01 · Silhouette' },
  { id: 'reveal', label: '02 · Geometry' },
  { id: 'detail', label: '03 · Suspension & Drive' },
  { id: 'adventure', label: '04 · Trail Ready' },
  { id: 'conclusion', label: '05 · Ride Peak' },
]

function checkWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

function createCylinderBetween(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  rTop: number,
  rBot: number,
  material: THREE.Material,
  radialSegments = 16
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1)
  const len = dir.length()
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, radialSegments)
  const mesh = new THREE.Mesh(geo, material)
  mesh.position.copy(p1).addScaledVector(dir, 0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
  return mesh
}

function buildWheel(
  radius: number,
  matRubber: THREE.Material,
  matAlloy: THREE.Material,
  matChrome: THREE.Material,
  matAccent: THREE.Material
): THREE.Group {
  const wheel = new THREE.Group()

  // Tyre carcass
  const tyreGeo = new THREE.TorusGeometry(radius, 0.085, 16, 48)
  const tyre = new THREE.Mesh(tyreGeo, matRubber)
  wheel.add(tyre)

  // Rim
  const rimGeo = new THREE.TorusGeometry(radius - 0.065, 0.028, 12, 48)
  const rim = new THREE.Mesh(rimGeo, matAlloy)
  wheel.add(rim)

  // Hub
  const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.22, 20)
  hubGeo.rotateX(Math.PI / 2)
  const hub = new THREE.Mesh(hubGeo, matAccent)
  wheel.add(hub)

  // Disc rotor (left side)
  const rotorGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.012, 32)
  rotorGeo.rotateX(Math.PI / 2)
  const rotor = new THREE.Mesh(rotorGeo, matChrome)
  rotor.position.z = 0.095
  wheel.add(rotor)

  // Spokes
  const spokeCount = 18
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2
    const pHub = new THREE.Vector3(Math.cos(angle) * 0.055, Math.sin(angle) * 0.055, i % 2 === 0 ? 0.06 : -0.06)
    const pRim = new THREE.Vector3(Math.cos(angle) * (radius - 0.075), Math.sin(angle) * (radius - 0.075), 0)
    wheel.add(createCylinderBetween(pHub, pRim, 0.005, 0.005, matChrome, 6))
  }

  return wheel
}

function buildEnduroBikeGroup(): {
  bikeGroup: THREE.Group
  frontWheel: THREE.Group
  rearWheel: THREE.Group
  groundPlane: THREE.Mesh
} {
  const bikeGroup = new THREE.Group()

  const matCarbon = new THREE.MeshStandardMaterial({
    color: 0x1d2023,
    metalness: 0.35,
    roughness: 0.42,
  })
  const matAlloy = new THREE.MeshStandardMaterial({
    color: 0x2c3035,
    metalness: 0.78,
    roughness: 0.28,
  })
  const matKashima = new THREE.MeshStandardMaterial({
    color: 0xd4a446,
    metalness: 0.88,
    roughness: 0.16,
  })
  const matChrome = new THREE.MeshStandardMaterial({
    color: 0xd4d8dc,
    metalness: 0.92,
    roughness: 0.18,
  })
  const matTrailOrange = new THREE.MeshStandardMaterial({
    color: 0xe65b27,
    metalness: 0.45,
    roughness: 0.32,
  })
  const matRubber = new THREE.MeshStandardMaterial({
    color: 0x141517,
    metalness: 0.05,
    roughness: 0.88,
  })

  // Key frame coordinates (side profile in XY, width in Z)
  const rearAxle = new THREE.Vector3(-1.12, -0.35, 0)
  const frontAxle = new THREE.Vector3(1.18, -0.35, 0)
  const bb = new THREE.Vector3(-0.18, -0.4, 0)
  const seatCluster = new THREE.Vector3(-0.42, 0.48, 0)
  const headBottom = new THREE.Vector3(0.68, 0.5, 0)
  const headTop = new THREE.Vector3(0.6, 0.72, 0)
  const forkCrown = new THREE.Vector3(0.71, 0.43, 0)
  const shockFrameMount = new THREE.Vector3(0.05, 0.36, 0)
  const rockerPivot = new THREE.Vector3(-0.34, 0.22, 0)

  // Wheels (29")
  const frontWheel = buildWheel(0.68, matRubber, matAlloy, matChrome, matTrailOrange)
  frontWheel.position.copy(frontAxle)
  bikeGroup.add(frontWheel)

  const rearWheel = buildWheel(0.68, matRubber, matAlloy, matChrome, matTrailOrange)
  rearWheel.position.copy(rearAxle)
  bikeGroup.add(rearWheel)

  // Main Carbon Front Triangle
  bikeGroup.add(createCylinderBetween(headTop, headBottom, 0.062, 0.065, matCarbon, 20)) // Head tube
  bikeGroup.add(createCylinderBetween(headTop, seatCluster, 0.048, 0.044, matCarbon, 18)) // Top tube
  bikeGroup.add(createCylinderBetween(headBottom, bb, 0.068, 0.072, matCarbon, 20)) // Down tube
  bikeGroup.add(createCylinderBetween(bb, seatCluster, 0.05, 0.056, matCarbon, 18)) // Seat tube

  // Bottom bracket shell
  const bbShellGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.2, 20)
  bbShellGeo.rotateX(Math.PI / 2)
  const bbShell = new THREE.Mesh(bbShellGeo, matAlloy)
  bbShell.position.copy(bb)
  bikeGroup.add(bbShell)

  // Rear Triangle (left + right stays)
  for (const zSide of [-0.09, 0.09]) {
    const pRear = new THREE.Vector3(rearAxle.x, rearAxle.y, zSide)
    const pBb = new THREE.Vector3(bb.x, bb.y, zSide * 0.65)
    const pRocker = new THREE.Vector3(rockerPivot.x, rockerPivot.y, zSide * 0.75)
    bikeGroup.add(createCylinderBetween(pBb, pRear, 0.026, 0.02, matCarbon, 12)) // Chainstay
    bikeGroup.add(createCylinderBetween(pRocker, pRear, 0.022, 0.018, matCarbon, 12)) // Seatstay
    bikeGroup.add(createCylinderBetween(pRocker, new THREE.Vector3(seatCluster.x + 0.06, seatCluster.y - 0.14, zSide * 0.55), 0.022, 0.022, matTrailOrange, 10)) // Rocker link
  }

  // Rear Shock
  bikeGroup.add(createCylinderBetween(shockFrameMount, rockerPivot, 0.045, 0.04, matAlloy, 16))
  bikeGroup.add(createCylinderBetween(
    shockFrameMount.clone().lerp(rockerPivot, 0.45),
    rockerPivot,
    0.032,
    0.032,
    matKashima,
    16
  ))

  // Front Suspension Fork (dual legs)
  for (const zSide of [-0.095, 0.095]) {
    const pCrown = new THREE.Vector3(forkCrown.x, forkCrown.y, zSide)
    const pMid = pCrown.clone().lerp(new THREE.Vector3(frontAxle.x, frontAxle.y, zSide), 0.46)
    const pAxle = new THREE.Vector3(frontAxle.x, frontAxle.y, zSide)
    bikeGroup.add(createCylinderBetween(pCrown, pMid, 0.032, 0.032, matKashima, 16)) // Stanchion
    bikeGroup.add(createCylinderBetween(pMid, pAxle, 0.04, 0.036, matCarbon, 16)) // Lower leg
  }
  // Fork crown & arch
  const crownGeo = new THREE.BoxGeometry(0.11, 0.055, 0.24)
  const crown = new THREE.Mesh(crownGeo, matAlloy)
  crown.position.copy(forkCrown)
  bikeGroup.add(crown)

  // Drivetrain (Chainring + Crankarms + Cassette)
  const chainringGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.015, 28)
  chainringGeo.rotateX(Math.PI / 2)
  const chainring = new THREE.Mesh(chainringGeo, matAlloy)
  chainring.position.set(bb.x, bb.y, -0.1)
  bikeGroup.add(chainring)

  const cassetteGeo = new THREE.CylinderGeometry(0.14, 0.06, 0.06, 24)
  cassetteGeo.rotateX(Math.PI / 2)
  const cassette = new THREE.Mesh(cassetteGeo, matChrome)
  cassette.position.set(rearAxle.x, rearAxle.y, -0.09)
  bikeGroup.add(cassette)

  for (const zSide of [-0.14, 0.14]) {
    const crankEnd = new THREE.Vector3(bb.x + (zSide > 0 ? 0.22 : -0.22), bb.y - (zSide > 0 ? 0.12 : -0.12), zSide)
    bikeGroup.add(createCylinderBetween(new THREE.Vector3(bb.x, bb.y, zSide), crankEnd, 0.02, 0.016, matAlloy, 10))
    const pedalGeo = new THREE.BoxGeometry(0.13, 0.024, 0.11)
    const pedal = new THREE.Mesh(pedalGeo, matTrailOrange)
    pedal.position.set(crankEnd.x, crankEnd.y, zSide + (zSide > 0 ? 0.06 : -0.06))
    bikeGroup.add(pedal)
  }

  // Dropper Seatpost & Saddle
  const saddleTop = new THREE.Vector3(seatCluster.x - 0.12, seatCluster.y + 0.34, 0)
  bikeGroup.add(createCylinderBetween(seatCluster, saddleTop, 0.026, 0.026, matKashima, 14))
  const saddleGeo = new THREE.BoxGeometry(0.36, 0.055, 0.16)
  const saddle = new THREE.Mesh(saddleGeo, matRubber)
  saddle.position.set(saddleTop.x - 0.03, saddleTop.y + 0.02, 0)
  saddle.rotation.z = 0.08
  bikeGroup.add(saddle)

  // Stem & Wide Riser Handlebars
  const stemTop = new THREE.Vector3(headTop.x - 0.04, headTop.y + 0.12, 0)
  bikeGroup.add(createCylinderBetween(headTop, stemTop, 0.03, 0.03, matAlloy, 14))
  const barAnchor = new THREE.Vector3(stemTop.x + 0.08, stemTop.y + 0.02, 0)
  bikeGroup.add(createCylinderBetween(stemTop, barAnchor, 0.028, 0.028, matTrailOrange, 12))

  const handlebarGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.96, 16)
  handlebarGeo.rotateX(Math.PI / 2)
  const handlebar = new THREE.Mesh(handlebarGeo, matCarbon)
  handlebar.position.copy(barAnchor)
  bikeGroup.add(handlebar)

  for (const zGrip of [-0.42, 0.42]) {
    const gripGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.18, 14)
    gripGeo.rotateX(Math.PI / 2)
    const grip = new THREE.Mesh(gripGeo, matTrailOrange)
    grip.position.set(barAnchor.x, barAnchor.y, zGrip)
    bikeGroup.add(grip)
  }

  // Subtle Trail Plinth / Ground Reference (fades in during Adventure stage)
  const groundGeo = new THREE.RingGeometry(0.4, 2.8, 48)
  groundGeo.rotateX(-Math.PI / 2)
  const groundMat = new THREE.MeshBasicMaterial({
    color: 0xe65b27,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
  })
  const groundPlane = new THREE.Mesh(groundGeo, groundMat)
  groundPlane.position.y = -1.12
  bikeGroup.add(groundPlane)

  return { bikeGroup, frontWheel, rearWheel, groundPlane }
}

export default function CinematicBikeScroll() {
  const containerRef = useRef<HTMLElement | null>(null)
  const mountRef = useRef<HTMLDivElement | null>(null)

  const [scrollProgress, setScrollProgress] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [useStaticFallback, setUseStaticFallback] = useState(false)

  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 })
  const dragRef = useRef({ isDown: false, startX: 0, rotY: 0 })
  const bikeGroupRef = useRef<THREE.Group | null>(null)
  const frontWheelRef = useRef<THREE.Group | null>(null)
  const rearWheelRef = useRef<THREE.Group | null>(null)
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null)
  const isVisibleRef = useRef(false)

  // Detect reduced motion, mobile (<768px), or missing WebGL
  useEffect(() => {
    const evaluateCapability = () => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const isMobile = window.innerWidth < 768
      const hasWebGL = checkWebGLAvailable()
      setUseStaticFallback(reducedMotion || isMobile || !hasWebGL)
    }
    evaluateCapability()
    window.addEventListener('resize', evaluateCapability)
    return () => window.removeEventListener('resize', evaluateCapability)
  }, [])

  // Lazy-initialise Three.js scene when visible
  useEffect(() => {
    if (useStaticFallback) return
    const mount = mountRef.current
    const container = containerRef.current
    if (!mount || !container) return

    let initialized = false
    let cleanupFn: (() => void) | null = null

    const initScene = () => {
      if (initialized) return
      initialized = true

      const width = mount.clientWidth || window.innerWidth
      const height = mount.clientHeight || window.innerHeight

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100)
      camera.position.set(0, 0.15, 5.2)

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
      renderer.setSize(width, height)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.25
      mount.appendChild(renderer.domElement)

      // Studio-to-trail lighting
      const ambient = new THREE.AmbientLight(0xffffff, 1.15)
      scene.add(ambient)

      const keyLight = new THREE.DirectionalLight(0xfff6ed, 2.4)
      keyLight.position.set(4, 5, 5)
      scene.add(keyLight)

      const rimLight = new THREE.DirectionalLight(0xe65b27, 2.2)
      rimLight.position.set(-5, 3, -3)
      scene.add(rimLight)
      rimLightRef.current = rimLight

      const fillLight = new THREE.DirectionalLight(0xd9e2d4, 0.9)
      fillLight.position.set(0, -3, 3)
      scene.add(fillLight)

      const { bikeGroup, frontWheel, rearWheel } = buildEnduroBikeGroup()
      bikeGroup.rotation.y = -0.35
      bikeGroup.rotation.x = 0.08
      scene.add(bikeGroup)

      bikeGroupRef.current = bikeGroup
      frontWheelRef.current = frontWheel
      rearWheelRef.current = rearWheel

      let rafId = 0
      const animate = () => {
        rafId = requestAnimationFrame(animate)
        if (!isVisibleRef.current) return

        mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.07
        mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.07

        renderer.render(scene, camera)
      }
      animate()
      renderer.render(scene, camera)

      const handleResize = () => {
        if (!mount) return
        const w = mount.clientWidth
        const h = mount.clientHeight
        if (!w || !h) return
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
      window.addEventListener('resize', handleResize)

      cleanupFn = () => {
        cancelAnimationFrame(rafId)
        window.removeEventListener('resize', handleResize)
        if (mount.contains(renderer.domElement)) {
          mount.removeChild(renderer.domElement)
        }
        renderer.dispose()
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        isVisibleRef.current = entry.isIntersecting
        if (entry.isIntersecting && !initialized) {
          initScene()
        }
      },
      { rootMargin: '400px' }
    )
    observer.observe(container)

    return () => {
      observer.disconnect()
      if (cleanupFn) cleanupFn()
    }
  }, [useStaticFallback])

  // Scroll synchronization
  useEffect(() => {
    if (useStaticFallback) return

    const handleScroll = () => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const totalScrollable = Math.max(1, containerRef.current.offsetHeight - window.innerHeight)
      const currentScroll = -rect.top
      const progress = Math.max(0, Math.min(1, currentScroll / totalScrollable))
      setScrollProgress(progress)

      const bike = bikeGroupRef.current
      if (!bike) return

      const tiltX = mouseRef.current.y * 0.14
      const tiltY = mouseRef.current.x * 0.2

      // Subtle wheel spin tied to scroll
      const wheelRot = -progress * Math.PI * 3
      if (frontWheelRef.current) frontWheelRef.current.rotation.z = wheelRot
      if (rearWheelRef.current) rearWheelRef.current.rotation.z = wheelRot

      if (progress < 0.2) {
        // 1. Introduction
        const p = progress / 0.2
        bike.position.set(0.35 + (1 - p) * -0.4, -0.05, p * 0.25)
        bike.rotation.set(0.08 + tiltX, -0.45 + p * 0.35 + tiltY, 0)
        bike.scale.setScalar(0.95 + p * 0.08)
      } else if (progress < 0.45) {
        // 2. Reveal
        const p = (progress - 0.2) / 0.25
        bike.position.set(0.35 + p * 0.45, 0.02, 0.25 + p * 0.15)
        bike.rotation.set(0.08 - p * 0.04 + tiltX, -0.1 + p * 0.75 + tiltY, 0)
        bike.scale.setScalar(1.03)
      } else if (progress < 0.7) {
        // 3. Detail (suspension, wheels, drivetrain)
        const p = (progress - 0.45) / 0.25
        bike.position.set(0.8 - p * 0.65, 0.08, 0.4 + p * 0.35)
        bike.rotation.set(0.04 + tiltX, 0.65 + p * 1.1 + tiltY, -0.03 * p)
        bike.scale.setScalar(1.03 + p * 0.08)
      } else if (progress < 0.88) {
        // 4. Adventure (warm trail lighting)
        const p = (progress - 0.7) / 0.18
        bike.position.set(0.15 - p * 0.15, 0.02, 0.75 - p * 0.25)
        bike.rotation.set(0.06 + tiltX, 1.75 + p * 1.15 + tiltY, 0)
        bike.scale.setScalar(1.11 - p * 0.05)
        if (rimLightRef.current) rimLightRef.current.intensity = 2.2 + p * 1.4
      } else {
        // 5. Conclusion
        const p = (progress - 0.88) / 0.12
        bike.position.set(0, -0.02, 0.5)
        bike.rotation.set(0.07 + tiltX, 2.9 + p * 0.3 + tiltY, 0)
        bike.scale.setScalar(1.06)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [useStaticFallback])

  // Global drag-to-rotate handlers
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current.isDown || !bikeGroupRef.current) return
      const deltaX = e.clientX - dragRef.current.startX
      bikeGroupRef.current.rotation.y = dragRef.current.rotY + deltaX * 0.012
    }
    const onUp = () => {
      dragRef.current.isDown = false
      setIsDragging(false)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  // Static / Mobile / Reduced-Motion / No-WebGL Fallback
  if (useStaticFallback) {
    return (
      <section
        aria-label="Built for the Ride showcase"
        className="relative bg-[#17191B] text-[#F7F7F5] overflow-hidden border-y border-white/10"
      >
        <div className="max-w-7xl mx-auto px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
              <Compass size={14} /> Built For The Ride
            </span>
            <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.06]">
              Built for the Ride.
            </h2>
            <p className="text-[#E5E5E2] text-base leading-relaxed max-w-lg">
              From technical climbs to the trails that make every descent worth it. Explore our
              full-suspension enduro, trail, and electric mountain bikes.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/bikes"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#C94A1B] transition-colors"
              >
                Explore Bikes <ArrowRight size={14} />
              </Link>
              <Link
                to="/builder"
                className="inline-flex items-center gap-2 rounded-[4px] border border-white/25 bg-white/5 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/15 transition-colors"
              >
                Build Your Bike
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-white/10">
              <img
                src="/peak-bikes-hero.png"
                alt="Full-suspension mountain bike on an alpine trail"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>
    )
  }

  const stageIndex = Math.min(4, Math.floor(scrollProgress * 5))

  return (
    <section
      ref={containerRef}
      onMouseMove={(e) => {
        const cx = (e.clientX / window.innerWidth) * 2 - 1
        const cy = (e.clientY / window.innerHeight) * 2 - 1
        mouseRef.current.targetX = cx
        mouseRef.current.targetY = -cy
      }}
      aria-label="Interactive 3D mountain bike scroll experience"
      className="relative bg-[#17191B] text-[#F7F7F5]"
      style={{ height: '280vh' }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center">
        {/* Studio-to-trail radial backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-opacity duration-700"
          style={{
            background:
              scrollProgress > 0.65
                ? 'radial-gradient(circle at 60% 50%, rgba(230,91,39,0.22) 0%, rgba(23,25,27,0.92) 55%, #17191B 100%)'
                : 'radial-gradient(circle at 60% 50%, rgba(217,226,212,0.12) 0%, rgba(23,25,27,0.95) 58%, #17191B 100%)',
          }}
        />

        {/* 3D WebGL Canvas */}
        <div
          ref={mountRef}
          onMouseDown={(e) => {
            dragRef.current.isDown = true
            dragRef.current.startX = e.clientX
            dragRef.current.rotY = bikeGroupRef.current ? bikeGroupRef.current.rotation.y : 0
            setIsDragging(true)
          }}
          className={`absolute inset-0 z-10 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          title="Drag to inspect the 3D mountain bike"
        />

        {/* Stage Overlay Content */}
        <div className="relative z-20 w-full max-w-7xl mx-auto px-6 lg:px-10 pointer-events-none h-full flex flex-col justify-between py-24">
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E65B27]">
              Peak Bikes · 3D Bike Study
            </span>
            <div className="hidden md:flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-[4px] border border-white/15 text-xs text-[#E5E5E2]">
              <RefreshCw size={12} className="text-[#E65B27]" />
              <span>Drag to rotate · Scroll to progress</span>
            </div>
          </div>

          {/* Left Narrative Content */}
          <div className="max-w-lg space-y-5 pointer-events-auto">
            {stageIndex === 0 && (
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
                  01 · Introduction
                </p>
                <h2 className="text-4xl sm:text-6xl font-semibold tracking-tight text-white leading-[1.04]">
                  Built for the Ride.
                </h2>
                <p className="text-[#E5E5E2] text-base leading-relaxed">
                  From technical climbs to the trails that make every descent worth it.
                </p>
              </div>
            )}

            {stageIndex === 1 && (
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
                  02 · Trail Geometry
                </p>
                <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.06]">
                  Balanced Kinematics.
                </h2>
                <p className="text-[#E5E5E2] text-base leading-relaxed">
                  Slack head angles, low bottom bracket stability, and progressive suspension linkage built for UK singletrack and alpine descents.
                </p>
              </div>
            )}

            {stageIndex === 2 && (
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
                  03 · Component Architecture
                </p>
                <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.06]">
                  Suspension, Wheels &amp; Drive.
                </h2>
                <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-3 rounded-[4px] bg-white/5 border border-white/10">
                    <SlidersHorizontal size={14} className="text-[#E65B27] mb-1.5" />
                    <div className="font-semibold text-white">160mm Travel</div>
                    <div className="text-[#E5E5E2]/70">Plush small-bump sensitivity</div>
                  </div>
                  <div className="p-3 rounded-[4px] bg-white/5 border border-white/10">
                    <Wrench size={14} className="text-[#E65B27] mb-1.5" />
                    <div className="font-semibold text-white">Workshop Dialled</div>
                    <div className="text-[#E5E5E2]/70">Custom-built to your spec</div>
                  </div>
                </div>
              </div>
            )}

            {stageIndex === 3 && (
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
                  04 · Ready for the Trail
                </p>
                <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.06]">
                  Confidence When It Counts.
                </h2>
                <p className="text-[#E5E5E2] text-base leading-relaxed">
                  29-inch trail wheelsets, 4-piston hydraulic braking, and verified component compatibility before dispatch.
                </p>
              </div>
            )}

            {stageIndex === 4 && (
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E65B27]">
                  05 · Your Specification
                </p>
                <h2 className="text-4xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.04]">
                  Built for the Ride.
                </h2>
                <p className="text-[#E5E5E2] text-base leading-relaxed">
                  Choose a complete mountain bike from live stock or configure your own dream build.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    to="/bikes"
                    className="inline-flex items-center gap-2 rounded-[4px] bg-[#E65B27] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#C94A1B] transition-colors"
                  >
                    Explore Bikes <ArrowRight size={14} />
                  </Link>
                  <Link
                    to="/builder"
                    className="inline-flex items-center gap-2 rounded-[4px] border border-white/25 bg-white/10 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/20 transition-colors"
                  >
                    Build Your Bike
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Stage Scrubber */}
          <div className="w-full flex items-center justify-between text-xs text-white/50 pt-4 border-t border-white/10">
            <div className="flex items-center gap-4 overflow-x-auto hide-scrollbar">
              {STAGES.map((s, idx) => (
                <span
                  key={s.id}
                  className={`whitespace-nowrap font-medium tracking-wider uppercase transition-colors ${
                    stageIndex === idx ? 'text-white' : 'text-white/35'
                  }`}
                >
                  {s.label}
                </span>
              ))}
            </div>
            <span className="font-mono text-white/70 shrink-0">{Math.round(scrollProgress * 100)}%</span>
          </div>
        </div>
      </div>
    </section>
  )
}
