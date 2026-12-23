import { isBarcode, parseCsvText } from '../admin/csv.ts'

/** One line of what a supplier has. Cost never leaves the server. */
export interface SupplierStockRow {
  barcode?: string
  supplier_sku?: string
  stock: number
  lead_time_days?: number
  cost?: number
  rrp?: number
}
export type SupplierColumn = keyof SupplierStockRow
export interface SupplierRead {
  rows: SupplierStockRow[]
  errors: { row: number; message: string }[]
}

/**
 * Every supplier is read through this shape. A live feed is a new adapter whose read() fetches
 * instead of taking a file; nothing after it changes.
 */
export interface SupplierAdapter {
  key: string
  label: string
  read(input: { file?: string; columnMap?: Partial<Record<SupplierColumn, string>> }): Promise<SupplierRead> | SupplierRead
}

const GUESSES: Record<SupplierColumn, string[]> = {
  barcode: ['barcode', 'ean', 'ean13', 'gtin', 'upc'],
  supplier_sku: ['supplier_sku', 'sku', 'part number', 'part no', 'product code', 'item code', 'code'],
  stock: ['stock', 'stock level', 'qty', 'quantity', 'available', 'stock qty', 'free stock'],
  lead_time_days: ['lead_time_days', 'lead time', 'lead time days'],
  cost: ['cost', 'trade', 'trade price', 'cost price', 'net price'],
  rrp: ['rrp', 'srp', 'retail price'],
}
const plain = (text: string) => text.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()

/** "12", "10+" and "> 10" are amounts. "Yes" is not: we would be guessing. */
function readStock(value: string): number | null {
  const match = value.replace(/,/g, '').match(/^>?\s*(-?\d+)(?:\.0+)?\s*\+?$/)
  return match ? Math.max(0, Number(match[1])) : null
}
const readMoney = (value: string) => {
  const text = value.replace(/[£,\s]/g, '')
  return /^\d+(\.\d+)?$/.test(text) ? Math.round(Number(text) * 100) / 100 : null
}

export const fileAdapter: SupplierAdapter = {
  key: 'file',
  label: 'Spreadsheet (CSV)',
  read({ file = '', columnMap = {} }) {
    const matrix = parseCsvText(file.replace(/^\uFEFF/, ''))
    if (matrix.length < 2) return { rows: [], errors: [{ row: 1, message: 'The file needs a header row and at least one item.' }] }
    const headers = matrix[0].map(plain)
    const index = {} as Record<SupplierColumn, number>
    for (const column of Object.keys(GUESSES) as SupplierColumn[]) {
      const named = columnMap[column]
      index[column] = named ? headers.indexOf(plain(named)) : headers.findIndex((h) => GUESSES[column].map(plain).includes(h))
      if (named && index[column] === -1) return { rows: [], errors: [{ row: 1, message: `There is no column called "${named}".` }] }
    }
    if (index.stock === -1) return { rows: [], errors: [{ row: 1, message: 'We could not find a stock column. Name it in the column settings.' }] }
    if (index.barcode === -1 && index.supplier_sku === -1) {
      return { rows: [], errors: [{ row: 1, message: 'We could not find a barcode or supplier code column. Name one in the column settings.' }] }
    }

    const rows: SupplierStockRow[] = []
    const errors: SupplierRead['errors'] = []
    matrix.slice(1).forEach((line, i) => {
      const cell = (column: SupplierColumn) => (index[column] === -1 ? '' : line[index[column]]?.trim() ?? '')
      const fail = (message: string) => errors.push({ row: i + 2, message })
      const stock = readStock(cell('stock'))
      if (stock === null) return fail(`"${cell('stock')}" is not a stock amount.`)
      const row: SupplierStockRow = { stock }
      const barcode = cell('barcode')
      if (barcode && !isBarcode(barcode)) return fail(`"${barcode}" is not a barcode. Format the column as text.`)
      if (barcode) row.barcode = barcode
      if (cell('supplier_sku')) row.supplier_sku = cell('supplier_sku')
      if (!row.barcode && !row.supplier_sku) return fail('This row has no barcode or supplier code.')
      for (const column of ['cost', 'rrp'] as const) {
        if (!cell(column)) continue
        const money = readMoney(cell(column))
        if (money === null) return fail(`"${cell(column)}" is not a price.`)
        row[column] = money
      }
      if (cell('lead_time_days')) {
        if (!/^\d+$/.test(cell('lead_time_days'))) return fail('Lead time must be a number of days.')
        row.lead_time_days = Number(cell('lead_time_days'))
      }
      rows.push(row)
    })
    return { rows, errors }
  },
}

export const SUPPLIER_ADAPTERS: Record<string, SupplierAdapter> = { file: fileAdapter }
