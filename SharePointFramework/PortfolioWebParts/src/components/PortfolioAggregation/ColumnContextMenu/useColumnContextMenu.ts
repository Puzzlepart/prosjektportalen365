import { IListGridColumnMenuProps, ProjectContentColumn } from 'pp365-shared-library'
import { usePortfolioAggregationContext } from '../context'
import { CLEAR_SORT, SET_GROUP_BY, SET_SORT, TOGGLE_COLUMN_CONTEXT_MENU } from '../reducer'
import { getColumnSettings } from './getColumnSettings'

/**
 * The aggregated overview's column menu, as the lists' shared menu takes it: sort both ways, group
 * by the column, its width, and the column settings, under the same rule as the toolbar's
 * «Handlinger» (`getColumnSettings`).
 */
export function useColumnContextMenu(): IListGridColumnMenuProps {
  const context = usePortfolioAggregationContext()
  return {
    menu: context.state.columnContextMenu ?? undefined,
    onDismiss: () => context.dispatch(TOGGLE_COLUMN_CONTEXT_MENU(null)),
    onSort: (column, descending) =>
      context.dispatch(
        SET_SORT({ column: column as ProjectContentColumn, isSortedDescending: descending })
      ),
    // The sort in force chosen again: back to the project name's order.
    onClearSort: () => context.dispatch(CLEAR_SORT()),
    groupBy: context.state.groupBy?.fieldName,
    onGroupBy: (column) =>
      context.dispatch(SET_GROUP_BY({ column: column as ProjectContentColumn })),
    columnSettings: getColumnSettings(context)
  }
}
