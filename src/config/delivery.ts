/** How an item travels. Prices for each are set in admin, never here. */
export const SHIPPING_CLASSES = [
  { value: 'standard', label: 'Parcel' },
  { value: 'oversized', label: 'Large parcel' },
  { value: 'bike_freight', label: 'Boxed bike' },
  { value: 'ebike_freight', label: 'Boxed e-bike' },
  { value: 'battery', label: 'Battery' },
] as const
export type ShippingClass = (typeof SHIPPING_CLASSES)[number]['value']
