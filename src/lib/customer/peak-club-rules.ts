export const RETENTION_EVENT_TYPES = [
  'customer_account_created',
  'peak_club_free_activated',
  'first_bike_registered',
  'additional_bike_registered',
  'bike_info_completed',
  'component_added_or_replaced',
  'warranty_recorded',
  'service_record_created',
  'maintenance_task_completed',
  'document_accessed',
  'support_request_created',
  'order_completed',
  'return_initiated',
  'account_revisited',
] as const

export type RetentionEventType = (typeof RETENTION_EVENT_TYPES)[number]

export interface PeakClubNextAction {
  id: string
  title: string
  description: string
  href: string
  cta: string
}

export function buildPeakClubNextActions(input: {
  bikes: Array<{
    id: string
    manufacturer: string
    model: string
    frame_serial_number: string | null
    warranty_status: string
  }>
  componentBikeIds: Set<string>
  overdueMaintenanceCount: number
  firstOverdueBikeId: string | null
}): PeakClubNextAction[] {
  const actions: PeakClubNextAction[] = []

  if (input.bikes.length === 0) {
    actions.push({
      id: 'register-first-bike',
      title: 'Register your first bike',
      description: 'Add your bike to unlock serial number protection, warranty tracking, and service history.',
      href: '/account/bikes',
      cta: 'Register a Bike',
    })
    return actions
  }

  const missingSerial = input.bikes.find(
    (b) => !b.frame_serial_number || b.frame_serial_number.trim() === ''
  )
  if (missingSerial) {
    actions.push({
      id: `serial-${missingSerial.id}`,
      title: `Record frame serial for ${missingSerial.manufacturer} ${missingSerial.model}`,
      description: 'Recording your frame serial helps protect ownership and streamline warranty claims.',
      href: `/account/bikes/${missingSerial.id}`,
      cta: 'Open Dossier',
    })
  }

  const missingComponents = input.bikes.find((b) => !input.componentBikeIds.has(b.id))
  if (missingComponents) {
    actions.push({
      id: `components-${missingComponents.id}`,
      title: `Log key components on ${missingComponents.manufacturer} ${missingComponents.model}`,
      description: 'Track your fork, shock, drivetrain, and brake upgrades for accurate maintenance history.',
      href: `/account/bikes/${missingComponents.id}`,
      cta: 'Add Components',
    })
  }

  if (input.overdueMaintenanceCount > 0 && input.firstOverdueBikeId) {
    actions.push({
      id: 'overdue-maintenance',
      title: `${input.overdueMaintenanceCount} maintenance task${input.overdueMaintenanceCount === 1 ? '' : 's'} overdue`,
      description: 'Review your maintenance schedule and mark completed tasks to keep your garage up to date.',
      href: `/account/bikes/${input.firstOverdueBikeId}`,
      cta: 'Review Maintenance',
    })
  }

  actions.push({
    id: 'register-additional-bike',
    title: 'Have another bike in your garage?',
    description: 'Peak Club Free supports unlimited bikes across MTB, Road, Gravel, e-MTB, and BMX.',
    href: '/account/bikes',
    cta: 'Add Another Bike',
  })

  return actions.slice(0, 3)
}
