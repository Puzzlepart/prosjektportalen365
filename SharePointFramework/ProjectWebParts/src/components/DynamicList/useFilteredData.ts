import { filterListItems } from 'pp365-shared-library'
import { useContext, useMemo } from 'react'
import { DynamicListContext, IDynamicListContext } from './context'

/**
 * The rows the list shows: those matching the search term in any column, narrowed by the active
 * filters, every filter having to match. Shared by the list and the Excel export, so that the
 * export holds what is shown.
 */
export function getFilteredItems(state: IDynamicListContext['state']): Record<string, any>[] {
  return filterListItems(
    state.data?.listItems,
    state.data?.listColumns,
    state.searchTerm,
    state.activeFilters
  )
}

/** Memoizes the rows matching the list search and every active filter. */
export function useFilteredData() {
  const context = useContext(DynamicListContext)

  return useMemo(
    () => getFilteredItems(context.state),
    [
      context.state.data?.listItems,
      context.state.data?.listColumns,
      context.state.searchTerm,
      context.state.activeFilters
    ]
  )
}
