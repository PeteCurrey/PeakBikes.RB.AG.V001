import React from 'react'
import { requireCustomerSession } from '@/lib/customer/auth'
import {
  getPeakClubSummary,
  recordRetentionEvent,
  triggerLifecycleNotification,
} from '@/lib/customer/peak-club'
import { getCustomerEntitlementContext } from '@/lib/customer/entitlements'
import {
  getCustomerBenefitsSummary,
  loadActiveBenefitsConfig,
} from '@/lib/customer/benefits'
import { PeakClubClient, type PeakClubBenefitOverview } from '@/components/account/PeakClubClient'

export const dynamic = 'force-dynamic'

function resolveBenefitStatus(
  hasPlus: boolean,
  featureEnabled: boolean,
  configActive: boolean
): 'Active' | 'Not Included' | 'Temporarily Unavailable' | 'Planned' {
  if (hasPlus && featureEnabled && configActive) return 'Active'
  if (hasPlus && (!featureEnabled || !configActive)) return 'Temporarily Unavailable'
  if (!hasPlus && featureEnabled && configActive) return 'Not Included'
  return 'Planned'
}

export default async function PeakClubPage() {
  const { customer } = await requireCustomerSession()
  const todayKey = new Date().toISOString().slice(0, 10)

  await Promise.all([
    recordRetentionEvent({
      customerId: customer.id,
      authUserId: customer.authUserId,
      email: customer.email,
      eventType: 'peak_club_free_activated',
      entityType: 'customer',
      entityId: customer.id,
      dedupeKey: `club-activated-${customer.id}`,
    }),
    recordRetentionEvent({
      customerId: customer.id,
      authUserId: customer.authUserId,
      email: customer.email,
      eventType: 'account_revisited',
      entityType: 'customer',
      entityId: customer.id,
      dedupeKey: `revisit-${todayKey}`,
      metadata: { surface: 'peak_club' },
    }),
    triggerLifecycleNotification({
      customerId: customer.id,
      eventType: 'peak_club_welcome',
      title: 'Welcome to Peak Club Free',
      body: 'Your Peak Club Free membership is active. Register your bikes to unlock serial tracking, warranties, and maintenance reminders.',
      actionUrl: '/account/bikes',
      entityType: 'customer',
      entityId: customer.id,
    }),
  ])

  const [summary, entitlementCtx, benefitsConfig, usageSummary] = await Promise.all([
    getPeakClubSummary(customer.id, customer.createdAt),
    getCustomerEntitlementContext(customer),
    loadActiveBenefitsConfig(),
    getCustomerBenefitsSummary(customer.id),
  ])

  const hasPlus = entitlementCtx.access.hasPlusAccess
  const plusSla = benefitsConfig.slaConfigs.find((s) => s.tier === 'plus')
  const benefitOverview: PeakClubBenefitOverview = {
    tier: entitlementCtx.tier,
    totalSavedGbp: usageSummary.totalSavedGbp,
    totalDiscountSavedGbp: usageSummary.totalDiscountSavedGbp,
    totalShippingSavedGbp: usageSummary.totalShippingSavedGbp,
    benefits: [
      {
        key: 'member_product_pricing',
        title: 'Member Product Pricing',
        description: 'Preferential member pricing on eligible parts, accessories & apparel (VAT inclusive).',
        status: resolveBenefitStatus(
          hasPlus,
          Boolean(benefitsConfig.entitlementFlags.member_product_pricing),
          benefitsConfig.pricingRules.length > 0
        ),
      },
      {
        key: 'enhanced_delivery',
        title: 'Enhanced Delivery',
        description: benefitsConfig.deliveryPolicy
          ? `Free standard UK delivery from £${benefitsConfig.deliveryPolicy.plusFreeThresholdGbp.toFixed(0)} (vs £${benefitsConfig.deliveryPolicy.standardFreeThresholdGbp.toFixed(0)} standard) on eligible items.`
          : 'Reduced free-delivery threshold on eligible Peak Bikes orders.',
        status: resolveBenefitStatus(
          hasPlus,
          Boolean(benefitsConfig.entitlementFlags.enhanced_delivery),
          Boolean(benefitsConfig.deliveryPolicy?.isActive)
        ),
      },
      {
        key: 'priority_support',
        title: 'Priority Customer Support',
        description: plusSla
          ? `Priority ticket triage with a ${plusSla.firstResponseTargetHours}h target first response.`
          : 'Priority support queue routing for Peak Club Plus members.',
        status: resolveBenefitStatus(
          hasPlus,
          Boolean(benefitsConfig.entitlementFlags.priority_support),
          Boolean(plusSla?.isActive)
        ),
      },
      {
        key: 'ai_pit_crew',
        title: 'AI Pit Crew',
        description: 'Bike-specific mechanical troubleshooting, torque guidance & compatibility intelligence.',
        status: 'Planned',
      },
    ],
  }

  return <PeakClubClient summary={summary} benefitOverview={benefitOverview} />
}
