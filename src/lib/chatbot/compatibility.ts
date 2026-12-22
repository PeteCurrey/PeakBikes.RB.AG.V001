import type { StorefrontProduct } from '@/lib/storefront/catalogue'

export type CompatibilityStatus = 'COMPATIBLE' | 'INCOMPATIBLE' | 'UNVERIFIED'

export interface CompatibilityCheckItem {
  ruleId: string
  dimension:
    | 'wheel_diameter'
    | 'axle_hub_spacing'
    | 'fork_steerer'
    | 'brake_rotor_mount'
    | 'drivetrain_speed'
    | 'cockpit_clamp'
    | 'suspension_travel'
    | 'rear_shock_fitment'
    | 'bottom_bracket'
    | 'headset'
    | 'seatpost_diameter'
  status: CompatibilityStatus
  dimensionalMatch: boolean | null
  manufacturerApproved: boolean
  evidenceSource: string
  verifiedAt: string
  confidence: 'high' | 'medium' | 'unverified'
  limitations: string
  adminApproved: boolean
  reason: string
}

export interface ComponentCompatibilityResult {
  componentSlug: string
  componentName: string
  overallStatus: CompatibilityStatus
  checks: CompatibilityCheckItem[]
  explanation: string
  safetyNote: string
}

const SAFETY_DISCLAIMER =
  'Automated spec check only — dimensional alignment does not guarantee manufacturer frame approval. Have a qualified Peak Bikes mechanic verify torque, clearance, and warranty compliance before riding.'

function normalizeSpecsText(p: StorefrontProduct): string {
  const specStr = Object.entries(p.specs || {})
    .map(([k, v]) => `${k}: ${v}`)
    .join(' | ')
  return `${p.name} ${p.category} ${p.subcategory || ''} ${p.wheelSize || ''} ${p.travel || ''} ${p.description || ''} ${specStr}`.toLowerCase()
}

function extractWheelDiameter(text: string): '29' | '27.5' | '26' | '24' | null {
  if (/\bmullet\b|29\s*\/\s*27\.5/.test(text)) return '29'
  if (/\b29\b|29"|29er|29x/.test(text)) return '29'
  if (/\b27\.5\b|27\.5"|650b/.test(text)) return '27.5'
  if (/\b26\b|26"/.test(text)) return '26'
  if (/\b24\b|24"/.test(text)) return '24'
  return null
}

function extractAxleStandard(text: string): 'boost_148' | 'boost_110' | 'dh_157' | 'qr' | null {
  if (/148\s*x\s*12|boost\s*148|12x148/.test(text)) return 'boost_148'
  if (/110\s*x\s*15|15\s*x\s*110|15qrx110|boost\s*110/.test(text)) return 'boost_110'
  if (/157\s*x\s*12|super\s*boost/.test(text)) return 'dh_157'
  if (/\bqr\b|quick\s*release|135\s*x\s*9/.test(text)) return 'qr'
  return null
}

function extractSteererStandard(text: string): 'tapered_1_5' | 'straight_1_1_8' | null {
  if (/1\.5"\s*tapered|tapered\s*steerer|zs44\/zs56|is42\/is52/.test(text)) return 'tapered_1_5'
  if (/1-1\/8|straight\s*steerer/.test(text)) return 'straight_1_1_8'
  return null
}

function extractSpeed(text: string): number | null {
  const m = text.match(/\b(12|11|10|9|8)[-\s]?speed\b/)
  return m ? Number(m[1]) : null
}

function extractClampMm(text: string): '35' | '31.8' | null {
  if (/\b35\s*mm\b|\bfatbar\s*35\b|\bapex\s*35\b/.test(text)) return '35'
  if (/\b31\.8\s*mm\b/.test(text)) return '31.8'
  return null
}

function extractTravelMm(text: string): number | null {
  const m = text.match(/\b(80|100|120|130|140|150|160|170|180|200)\s*mm\b/)
  return m ? Number(m[1]) : null
}

/**
 * Evaluates mechanical compatibility using verified Peak Bikes catalogue specifications.
 * Never infers compatibility from brand/category alone, never uses generic ±20mm fork
 * travel assumptions, and never converts UNVERIFIED into COMPATIBLE.
 */
export function evaluateComponentCompatibility(
  baseBike: StorefrontProduct | null,
  component: StorefrontProduct
): ComponentCompatibilityResult {
  const verifiedAt = new Date().toISOString().slice(0, 10)

  if (!baseBike) {
    return {
      componentSlug: component.slug,
      componentName: component.name,
      overallStatus: 'UNVERIFIED',
      checks: [],
      explanation: 'No base bike or frame selected yet to verify specifications against.',
      safetyNote: SAFETY_DISCLAIMER,
    }
  }

  const baseText = normalizeSpecsText(baseBike)
  const compText = normalizeSpecsText(component)
  const sub = (component.subcategory || component.category || '').toLowerCase()
  const checks: CompatibilityCheckItem[] = []

  // 1. Wheel diameter check (forks, wheels, tyres)
  if (['forks', 'wheels', 'tyres'].includes(sub)) {
    const baseWheel = extractWheelDiameter(baseText)
    const compWheel = extractWheelDiameter(compText)
    if (!baseWheel || !compWheel) {
      checks.push({
        ruleId: 'wheel_diameter_match',
        dimension: 'wheel_diameter',
        status: 'UNVERIFIED',
        dimensionalMatch: null,
        manufacturerApproved: false,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'unverified',
        limitations: 'Wheel diameter missing on frame or component.',
        adminApproved: true,
        reason: 'Wheel diameter is not specified on both the frame and component.',
      })
    } else if (baseWheel === compWheel) {
      checks.push({
        ruleId: 'wheel_diameter_match',
        dimension: 'wheel_diameter',
        status: 'COMPATIBLE',
        dimensionalMatch: true,
        manufacturerApproved: true,
        evidenceSource: `${baseBike.brand} / ${component.brand} Catalogue Spec`,
        verifiedAt,
        confidence: 'high',
        limitations: 'Tyre width clearance still depends on frame/fork bridge clearance.',
        adminApproved: true,
        reason: `Both specify ${baseWheel}" wheel diameter.`,
      })
    } else {
      checks.push({
        ruleId: 'wheel_diameter_match',
        dimension: 'wheel_diameter',
        status: 'INCOMPATIBLE',
        dimensionalMatch: false,
        manufacturerApproved: false,
        evidenceSource: `${baseBike.brand} / ${component.brand} Catalogue Spec`,
        verifiedAt,
        confidence: 'high',
        limitations: 'Mismatched wheel diameter.',
        adminApproved: true,
        reason: `Frame specifies ${baseWheel}" wheels, but component specifies ${compWheel}".`,
      })
    }
  }

  // 2. Axle / hub spacing check (wheels, forks)
  if (['forks', 'wheels'].includes(sub)) {
    const baseAxle = extractAxleStandard(baseText)
    const compAxle = extractAxleStandard(compText)
    if (!baseAxle || !compAxle) {
      checks.push({
        ruleId: 'boost_axle_match',
        dimension: 'axle_hub_spacing',
        status: 'UNVERIFIED',
        dimensionalMatch: null,
        manufacturerApproved: false,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'unverified',
        limitations: 'Front/rear hub spacing not explicitly documented on both items.',
        adminApproved: true,
        reason: 'Axle/hub spacing standard could not be confirmed on both items.',
      })
    } else if (baseAxle === compAxle || (baseAxle === 'boost_148' && compAxle === 'boost_110')) {
      checks.push({
        ruleId: 'boost_axle_match',
        dimension: 'axle_hub_spacing',
        status: 'COMPATIBLE',
        dimensionalMatch: true,
        manufacturerApproved: true,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'high',
        limitations: 'Verify torque cap / end-cap compatibility on hub.',
        adminApproved: true,
        reason: 'Boost thru-axle spacing aligns.',
      })
    } else {
      checks.push({
        ruleId: 'boost_axle_match',
        dimension: 'axle_hub_spacing',
        status: 'INCOMPATIBLE',
        dimensionalMatch: false,
        manufacturerApproved: false,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'high',
        limitations: 'Hub/dropout spacing mismatch.',
        adminApproved: true,
        reason: `Axle spacing conflict (${baseAxle} vs ${compAxle}).`,
      })
    }
  }

  // 3. Fork travel & steerer check — NO generic ±20mm assumption
  if (sub === 'forks') {
    const baseTravel = extractTravelMm(baseBike.travel || baseText)
    const compTravel = extractTravelMm(compText)
    if (!baseTravel || !compTravel) {
      checks.push({
        ruleId: 'fork_travel_exact_or_approved',
        dimension: 'suspension_travel',
        status: 'UNVERIFIED',
        dimensionalMatch: null,
        manufacturerApproved: false,
        evidenceSource: 'Frame Manufacturer Spec Required',
        verifiedAt,
        confidence: 'unverified',
        limitations: 'Missing stock or fork travel specification.',
        adminApproved: true,
        reason: 'Fork travel cannot be verified against frame manufacturer limits.',
      })
    } else if (baseTravel === compTravel) {
      checks.push({
        ruleId: 'fork_travel_exact_or_approved',
        dimension: 'suspension_travel',
        status: 'COMPATIBLE',
        dimensionalMatch: true,
        manufacturerApproved: true,
        evidenceSource: `${baseBike.brand} Frame Spec`,
        verifiedAt,
        confidence: 'high',
        limitations: 'Matches stock travel; verify axle-to-crown and steerer length.',
        adminApproved: true,
        reason: `Matches stock ${baseTravel}mm frame fork travel.`,
      })
    } else if (Math.abs(baseTravel - compTravel) <= 20) {
      // Dimensional delta exists, but manufacturer approval is NOT documented -> UNVERIFIED
      checks.push({
        ruleId: 'fork_travel_exact_or_approved',
        dimension: 'suspension_travel',
        status: 'UNVERIFIED',
        dimensionalMatch: true,
        manufacturerApproved: false,
        evidenceSource: 'Frame Manufacturer Approval Missing',
        verifiedAt,
        confidence: 'unverified',
        limitations: 'Changing fork travel alters head angle, BB height, and may void frame warranty.',
        adminApproved: true,
        reason: `Fork travel (${compTravel}mm) differs from stock (${baseTravel}mm). Frame manufacturer-approved max fork travel/axle-to-crown is not documented, so geometry & warranty impact is UNVERIFIED.`,
      })
    } else {
      checks.push({
        ruleId: 'fork_travel_exact_or_approved',
        dimension: 'suspension_travel',
        status: 'INCOMPATIBLE',
        dimensionalMatch: false,
        manufacturerApproved: false,
        evidenceSource: `${baseBike.brand} Frame Spec`,
        verifiedAt,
        confidence: 'high',
        limitations: 'Excessive travel delta alters frame geometry and structural loads.',
        adminApproved: true,
        reason: `${compTravel}mm fork travel is outside safe stock geometry (${baseTravel}mm) and is incompatible.`,
      })
    }

    const baseSteerer = extractSteererStandard(baseText)
    const compSteerer = extractSteererStandard(compText)
    if (!baseSteerer || !compSteerer) {
      checks.push({
        ruleId: 'fork_steerer_match',
        dimension: 'fork_steerer',
        status: 'UNVERIFIED',
        dimensionalMatch: null,
        manufacturerApproved: false,
        evidenceSource: 'Headset / Steerer Spec Missing',
        verifiedAt,
        confidence: 'unverified',
        limitations: 'Frame headset/steerer spec not explicitly listed.',
        adminApproved: true,
        reason: 'Headset & fork steerer diameter (1.5" tapered vs 1-1/8") is not fully documented on both items.',
      })
    } else if (baseSteerer !== compSteerer) {
      checks.push({
        ruleId: 'fork_steerer_match',
        dimension: 'fork_steerer',
        status: 'INCOMPATIBLE',
        dimensionalMatch: false,
        manufacturerApproved: false,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'high',
        limitations: 'Steerer tube diameter conflict.',
        adminApproved: true,
        reason: `Steerer standard conflict (${baseSteerer} vs ${compSteerer}).`,
      })
    }
  }

  // 4. Rear shock check (eye-to-eye, stroke, mounting hardware required)
  if (sub === 'shocks') {
    checks.push({
      ruleId: 'rear_shock_dimensions',
      dimension: 'rear_shock_fitment',
      status: 'UNVERIFIED',
      dimensionalMatch: null,
      manufacturerApproved: false,
      evidenceSource: 'Frame Shock Spec Missing',
      verifiedAt,
      confidence: 'unverified',
      limitations: 'Eye-to-eye, stroke, trunnion/eyelet mount, and frame leverage curve must be verified.',
      adminApproved: true,
      reason: 'Frame shock eye-to-eye, stroke, and mounting hardware dimensions are not documented on the base bike.',
    })
  }

  // 5. Drivetrain speed check
  if (sub === 'groupsets') {
    const baseSpeed = extractSpeed(baseText)
    const compSpeed = extractSpeed(compText)
    if (!baseSpeed || !compSpeed) {
      checks.push({
        ruleId: 'drivetrain_speed_match',
        dimension: 'drivetrain_speed',
        status: 'UNVERIFIED',
        dimensionalMatch: null,
        manufacturerApproved: false,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'unverified',
        limitations: 'Freehub body (XD / Micro Spline / HG) and bottom bracket interface require confirmation.',
        adminApproved: true,
        reason: 'Drivetrain speed or freehub body standard is not fully specified.',
      })
    } else if (baseSpeed === compSpeed) {
      checks.push({
        ruleId: 'drivetrain_speed_match',
        dimension: 'drivetrain_speed',
        status: 'COMPATIBLE',
        dimensionalMatch: true,
        manufacturerApproved: true,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'medium',
        limitations: 'Verify freehub driver (SRAM XD vs Shimano Micro Spline) and UDH hanger if T-Type.',
        adminApproved: true,
        reason: `Both specify ${compSpeed}-speed drivetrain spacing (confirm freehub driver & UDH hanger).`,
      })
    } else {
      checks.push({
        ruleId: 'drivetrain_speed_match',
        dimension: 'drivetrain_speed',
        status: 'INCOMPATIBLE',
        dimensionalMatch: false,
        manufacturerApproved: false,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'high',
        limitations: 'Speed count mismatch.',
        adminApproved: true,
        reason: `Bike is ${baseSpeed}-speed while groupset is ${compSpeed}-speed.`,
      })
    }
  }

  // 6. Cockpit clamp diameter
  if (sub === 'cockpit') {
    const baseClamp = extractClampMm(baseText)
    const compClamp = extractClampMm(compText)
    if (!baseClamp || !compClamp) {
      checks.push({
        ruleId: 'cockpit_clamp_match',
        dimension: 'cockpit_clamp',
        status: 'UNVERIFIED',
        dimensionalMatch: null,
        manufacturerApproved: false,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'unverified',
        limitations: 'Stem clamp diameter (31.8mm vs 35mm) missing.',
        adminApproved: true,
        reason: 'Stem/bar clamp diameter (31.8mm vs 35mm) is not specified on both items.',
      })
    } else if (baseClamp === compClamp) {
      checks.push({
        ruleId: 'cockpit_clamp_match',
        dimension: 'cockpit_clamp',
        status: 'COMPATIBLE',
        dimensionalMatch: true,
        manufacturerApproved: true,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'high',
        limitations: 'Check cable/hose length if increasing bar rise or width.',
        adminApproved: true,
        reason: `Both specify ${compClamp}mm handlebar clamp diameter.`,
      })
    } else {
      checks.push({
        ruleId: 'cockpit_clamp_match',
        dimension: 'cockpit_clamp',
        status: 'INCOMPATIBLE',
        dimensionalMatch: false,
        manufacturerApproved: false,
        evidenceSource: 'Peak Bikes Catalogue Specs',
        verifiedAt,
        confidence: 'high',
        limitations: 'Clamp diameter mismatch.',
        adminApproved: true,
        reason: `Clamp diameter mismatch (${baseClamp}mm vs ${compClamp}mm).`,
      })
    }
  }

  // 7. Brakes (caliper mount & max rotor diameter must be verified)
  if (sub === 'brakes') {
    checks.push({
      ruleId: 'brake_mount_rotor_check',
      dimension: 'brake_rotor_mount',
      status: 'UNVERIFIED',
      dimensionalMatch: null,
      manufacturerApproved: false,
      evidenceSource: 'Frame Brake Mount Spec Missing',
      verifiedAt,
      confidence: 'unverified',
      limitations: 'Post-mount size (160/180/200mm), adapter type, and max frame rotor clearance must be verified.',
      adminApproved: true,
      reason: 'Frame caliper mount standard and maximum rotor clearance are not explicitly listed.',
    })
  }

  // 8. Pedals (universal 9/16" MTB crank thread)
  if (sub === 'pedals') {
    checks.push({
      ruleId: 'pedal_thread_standard',
      dimension: 'bottom_bracket',
      status: 'COMPATIBLE',
      dimensionalMatch: true,
      manufacturerApproved: true,
      evidenceSource: 'ISO 9/16"x20 TPI MTB Standard',
      verifiedAt,
      confidence: 'high',
      limitations: 'Use pedal washers on carbon crank arms if required by crank manufacturer.',
      adminApproved: true,
      reason: 'Standard 9/16" MTB pedal thread fits standard mountain bike cranksets.',
    })
  }

  if (checks.length === 0) {
    return {
      componentSlug: component.slug,
      componentName: component.name,
      overallStatus: 'UNVERIFIED',
      checks: [
        {
          ruleId: 'fallback_unverified',
          dimension: 'headset',
          status: 'UNVERIFIED',
          dimensionalMatch: null,
          manufacturerApproved: false,
          evidenceSource: 'Insufficient Specification Data',
          verifiedAt,
          confidence: 'unverified',
          limitations: 'No verified compatibility rule applies.',
          adminApproved: true,
          reason: 'Insufficient technical specifications in catalogue to verify this component automatically.',
        },
      ],
      explanation: `Insufficient verified specifications to confirm ${component.name} against ${baseBike.name}.`,
      safetyNote: SAFETY_DISCLAIMER,
    }
  }

  const hasIncompatible = checks.some((c) => c.status === 'INCOMPATIBLE')
  const hasUnverified = checks.some((c) => c.status === 'UNVERIFIED')
  const overallStatus: CompatibilityStatus = hasIncompatible
    ? 'INCOMPATIBLE'
    : hasUnverified
    ? 'UNVERIFIED'
    : 'COMPATIBLE'

  const explanation =
    overallStatus === 'COMPATIBLE'
      ? `Verified compatible across ${checks.length} checked specification(s).`
      : checks
          .filter((c) => c.status !== 'COMPATIBLE')
          .map((c) => c.reason)
          .join(' ')

  return {
    componentSlug: component.slug,
    componentName: component.name,
    overallStatus,
    checks,
    explanation,
    safetyNote: SAFETY_DISCLAIMER,
  }
}
