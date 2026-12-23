import { get } from '@microsoft/sp-lodash-subset'

/**
 * The values a list's filter offers for a cell: each part of a value that holds several (`a;b`,
 * terms or people), each pair of a lookup (`1;#Alfa;#2;#Bravo`) whole, so its title can be read,
 * and any other value as it is. `generateFilters` makes the choices with it and `filterListItems`
 * finds the rows with it.
 *
 * @param value The cell's value
 */
export function splitFilterValue(value: any): any[] {
  if (typeof value !== 'string') return [value]
  if (value.includes(';#')) {
    const parts = value.split(';#')
    const pairs: string[] = []
    for (let i = 0; i + 1 < parts.length; i += 2) pairs.push(`${parts[i]};#${parts[i + 1]}`)
    return pairs
  }
  return value.split(';')
}

/**
 * The rows a list shows: those matching `searchTerm` in any of `columns`, ignoring case, narrowed
 * by `activeFilters`, every filter having to match. Shared by a list and its Excel export, so that
 * the export holds what is shown.
 *
 * @param items The list's rows; none gives none
 * @param columns The columns the search looks in, by their `fieldName`
 * @param searchTerm Shows every row when empty or only spaces
 * @param activeFilters The values kept per field name; a field without values filters nothing, and
 * a cell with several values (`splitFilterValue`) is kept when it holds one of them
 *
 * @returns A new array, also when nothing is filtered
 */
export function filterListItems<T extends Record<string, any>>(
  items: T[] | undefined,
  columns: { fieldName?: string }[] | undefined,
  searchTerm?: string,
  activeFilters?: Record<string, string[]>
): T[] {
  if (!items) {
    return []
  }

  let result = [...items]

  if (searchTerm && searchTerm.trim() !== '') {
    const term = searchTerm.toLowerCase()
    result = result.filter((item) =>
      (columns ?? []).some((column) => {
        const value = get(item, column.fieldName, '')
        return String(value).toLowerCase().indexOf(term) !== -1
      })
    )
  }

  if (activeFilters && Object.keys(activeFilters).length > 0) {
    result = result.filter((item) =>
      Object.entries(activeFilters).every(([fieldName, filterValues]) => {
        if (!filterValues || filterValues.length === 0) return true
        return splitFilterValue(get(item, fieldName, '')).some((value) =>
          filterValues.includes(String(value))
        )
      })
    )
  }

  return result
}
