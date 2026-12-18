import {
  IListGridColumnMenuProps,
  ProjectColumn,
  ProjectColumnCustomSort
} from 'pp365-shared-library'
import { useContext } from 'react'
import { PortfolioOverviewContext } from '../context'
import { CLEAR_SORT, SET_GROUP_BY, SET_SORT, TOGGLE_COLUMN_CONTEXT_MENU } from '../reducer'
import { getColumnSettings } from './getColumnSettings'

/**
 * The portfolio overview's column menu, as the lists' shared menu takes it: sort both ways and by
 * the column's own orders, group by it, its width, and the column settings with «Vis eller skjul
 * kolonner», which only the add column's menu had until 1.16. The settings follow the same rule as
 * the toolbar's «Handlinger» (`getColumnSettings`).
 */
export function useColumnContextMenu(): IListGridColumnMenuProps {
  const context = useContext(PortfolioOverviewContext)
  return {
    menu: context?.state.columnContextMenu ?? undefined,
    onDismiss: () => context?.dispatch(TOGGLE_COLUMN_CONTEXT_MENU(null)),
    onSort: (column, descending) =>
      context.dispatch(
        SET_SORT({ column: column as ProjectColumn, isSortedDescending: descending })
      ),
    // The sort in force chosen again: back to the search's order.
    onClearSort: () => context.dispatch(CLEAR_SORT()),
    customSort: context?.state.sortBy?.customSort?.name,
    onCustomSort: (column, customSort) =>
      context.dispatch(
        SET_SORT({
          column: column as ProjectColumn,
          customSort: customSort as ProjectColumnCustomSort
        })
      ),
    groupBy: context?.state.groupBy?.fieldName,
    onGroupBy: (column) => context.dispatch(SET_GROUP_BY(column as ProjectColumn)),
    columnSettings: getColumnSettings(context)
  }
}
