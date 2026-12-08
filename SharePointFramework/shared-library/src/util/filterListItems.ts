import { get } from '@microsoft/sp-lodash-subset'

/**
 * The rows a list shows: those matching `searchTerm` in any of `columns`, ignoring case, narrowed
 * by `activeFilters`, every filter having to match. Shared by a list and its Excel export, so that
 * the export holds what is shown.
 *
 * @param items The list's rows; none gives none
 * @param columns The columns the search looks in, by their `fieldName`
 * @param searchTerm Shows every row when empty or only spaces
 * @param activeFilters The values kept per field name; a field without values filters nothing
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
        const itemValue = get(item, fieldName, '')
        return filterValues.includes(String(itemValue))
      })
    )
  }

  return result
}
