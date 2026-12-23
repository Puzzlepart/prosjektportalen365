import { IListColumn } from 'pp365-shared-library'

/** Field types whose text is a number. */
const NUMBER_TYPES = ['number', 'currency', 'integer', 'counter']

/** Field types whose text is a date. */
const DATE_TYPES = ['datetime', 'date']

/**
 * A section's column's field type, in lower case (`data.type`, SharePoint's `TypeAsString`).
 *
 * @param column The column
 */
export function sectionColumnType(column: IListColumn): string {
  return String(column?.data?.type ?? '').toLowerCase()
}

/**
 * The number a cell's text shows, as SharePoint writes it in the site's language: «2 500,5» on a
 * Norwegian site, «2,500.5» on an English one, an amount with its currency («kr 2 500,00»). Not a
 * number without digits.
 *
 * @param text The cell's text
 */
export function parseSectionNumber(text: string): number {
  let value = String(text ?? '').replace(/[^\d,.-]/g, '')
  if (!/\d/.test(value)) return NaN
  const comma = value.lastIndexOf(',')
  const dot = value.lastIndexOf('.')
  // The last separator is the decimal one; the other separates thousands.
  if (comma > dot) value = value.replace(/\./g, '').replace(',', '.')
  else value = value.replace(/,/g, '')
  return parseFloat(value)
}

/**
 * The time a cell's date shows, as SharePoint writes it in the site's language: «15.03.2026» (day
 * first) on a Norwegian site, «3/15/2026» (month first) on an English one, or an ISO date. Not a
 * time for text that is none of them.
 *
 * @param text The cell's text
 */
export function parseSectionDate(text: string): number {
  const value = String(text ?? '').trim()
  let match = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/)
  if (match) return Date.UTC(+match[3], +match[2] - 1, +match[1])
  match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (match) return Date.UTC(+match[3], +match[1] - 1, +match[2])
  match = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) return Date.UTC(+match[1], +match[2] - 1, +match[3])
  return NaN
}

/**
 * Compares two values that may not be there, those without one together at the end (`blanksLast`
 * keeps them there in both directions).
 *
 * @param a The first value
 * @param b The second value
 */
function compareValues(a: number, b: number) {
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.isNaN(a) ? (Number.isNaN(b) ? 0 : 1) : -1
  return a - b
}

/**
 * The rows with an empty cell in the column moved after the others, keeping both groups' order:
 * last in both directions, as the shared sort has text. Sorted by a column's own order and then
 * reversed for «Nyeste først», a row without a date came first.
 *
 * @param items The rows, sorted
 * @param fieldName The sorted column's field
 */
export function blanksLast<T extends Record<string, any>>(items: T[], fieldName: string): T[] {
  const isBlank = (item: T) => String(item?.[fieldName] ?? '').trim() === ''
  return [...items.filter((item) => !isBlank(item)), ...items.filter(isBlank)]
}

/**
 * A section's column's own order, for a column whose text does not sort as it reads: a number or
 * an amount by value, a date by time, and a calculated column by value where both rows show a
 * number. None for text, which the shared sort compares in Norwegian order.
 *
 * @param column The column
 */
export function sectionCompareFor(column: IListColumn) {
  const text = (item: Record<string, any>) => item?.[column.fieldName]
  const type = sectionColumnType(column)
  if (NUMBER_TYPES.includes(type)) {
    return (a: Record<string, any>, b: Record<string, any>) =>
      compareValues(parseSectionNumber(text(a)), parseSectionNumber(text(b)))
  }
  if (DATE_TYPES.includes(type)) {
    return (a: Record<string, any>, b: Record<string, any>) =>
      compareValues(parseSectionDate(text(a)), parseSectionDate(text(b)))
  }
  if (type === 'calculated') {
    return (a: Record<string, any>, b: Record<string, any>) => {
      const [x, y] = [parseSectionNumber(text(a)), parseSectionNumber(text(b))]
      return Number.isNaN(x) || Number.isNaN(y)
        ? String(text(a) ?? '').localeCompare(String(text(b) ?? ''), 'nb')
        : x - y
    }
  }
  return undefined
}
