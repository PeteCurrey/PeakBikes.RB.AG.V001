/** The approved frame size chart, by rider height. General guidance: the maker's own chart wins. */
export const FRAME_SIZES = [
  { size: 'S', from: 157, to: 168, imperial: '5\'2"–5\'6"' },
  { size: 'M', from: 168, to: 178, imperial: '5\'6"–5\'10"' },
  { size: 'L', from: 178, to: 188, imperial: '5\'10"–6\'2"' },
  { size: 'XL', from: 188, to: 198, imperial: '6\'2"–6\'6"' },
] as const

/** Null for a height the chart does not cover. */
export const frameSizeFor = (cm: number) =>
  FRAME_SIZES.find((row) => cm >= row.from && (cm < row.to || (row.size === 'XL' && cm <= row.to))) ?? null

export const SIZE_CHART_TEXT = FRAME_SIZES.map((r) => `${r.size}: ${r.from} to ${r.to} cm`).join(', ')
