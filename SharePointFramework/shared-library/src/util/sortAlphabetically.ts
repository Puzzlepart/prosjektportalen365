import { stringIsNullOrEmpty } from '@pnp/core'
import { getObjectValue } from './'

/**
 * Compares text in Norwegian order: Æ, Ø and Å after Z, in that order. Compared by code units,
 * Å came first of the three, since its code unit is the lowest.
 */
const norwegianCollator = new Intl.Collator('nb-NO')

/**
 * Sorts alphabetically, ignoring case: text in Norwegian order, other values as they compare.
 */
export function sortAlphabetically<T>(a: T, b: T, ascending?: boolean, property?: string): number {
  const aValue = getObjectValue(a, property, '*') || a
  const bValue = getObjectValue(b, property, '*') || b
  const lowerAValue = typeof aValue === 'string' ? aValue.toLowerCase() : aValue
  const lowerBValue = typeof bValue === 'string' ? bValue.toLowerCase() : bValue

  if (typeof aValue === 'string' && stringIsNullOrEmpty(lowerAValue as string)) {
    return 1
  }
  if (typeof bValue === 'string' && stringIsNullOrEmpty(lowerBValue as string)) {
    return -1
  }

  if (typeof lowerAValue === 'string' && typeof lowerBValue === 'string') {
    const order = norwegianCollator.compare(lowerAValue, lowerBValue)
    if (order === 0) return 0
    return order < 0 === !!ascending ? -1 : 1
  }

  if (lowerAValue < lowerBValue) {
    return ascending ? -1 : 1
  }
  if (lowerAValue > lowerBValue) {
    return ascending ? 1 : -1
  }
  return 0
}
