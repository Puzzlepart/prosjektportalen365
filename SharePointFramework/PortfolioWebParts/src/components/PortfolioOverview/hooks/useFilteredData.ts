import strings from 'PortfolioWebPartsStrings'
import sortArray from 'array-sort'
import {
  getObjectValue as get,
  ProjectColumn,
  tryParseCurrency,
  tryParseInt
} from 'pp365-shared-library'
import _ from 'underscore'
import { IListGroup } from '../../List'
import { sortItems } from '../../List/sortItems'
import { IPortfolioOverviewContext } from '../context'
import { IPortfolioOverviewState } from '../types'
import { applyActiveFilters } from './applyActiveFilters'
import { getBooleanDisplayValue, isBooleanColumn, normalizeBooleanValue } from './booleanColumn'

/**
 * Label a group using boolean display settings or numeric/currency formatting.
 */
function getGroupDisplayName(column: ProjectColumn, value: string) {
  let displayValue = value
  if (isBooleanColumn(column)) {
    return `${column.name}: ${getBooleanDisplayValue(column, value)}`
  }
  switch (column.dataType) {
    case 'number':
      displayValue = tryParseInt(value, strings.NotSet) as string
      break
    case 'currency':
      displayValue = tryParseCurrency(value, strings.NotSet, 'kr', 0, 2)
      break
  }
  return `${column.name}: ${displayValue}`
}

/**
 * Create groups based on `items`, `columns` and `groupBy` field. The groups come by their names,
 * or, grouped by the column a custom sort is chosen for, in that sort's order: the phases in
 * their logical order with the decision points between them, as the rows come without groups.
 */
function createGroups(items: any[], state: IPortfolioOverviewState) {
  if (!state.groupBy) return { items, columns: state.columns, groups: null }
  const isBooleanGroupBy = isBooleanColumn(state.groupBy)
  const groupOrder =
    !isBooleanGroupBy && state.sortBy?.column?.fieldName === state.groupBy.fieldName
      ? state.sortBy.customSort?.order
      : undefined
  // Within the groups the rows are sorted as the list sorts them without groups (`sortItems`:
  // numbers by value, a custom sort in its order). Both sorts by the group value below are
  // stable, so they make each group contiguous, which the `startIndex`/`count` based grouping
  // depends on, and keep that order within it.
  items = [...items]
  if (state.sortBy) {
    items = sortItems(
      items,
      state.sortBy.column,
      !state.sortBy.column.isSortedDescending,
      state.sortBy.customSort?.order
    )
  }
  // For boolean columns the raw values can't be used to group by, as items without a value are
  // rendered as the false label in the grid and have to end up in the same group as the explicit
  // false values, so they are grouped by the normalized value.
  items = isBooleanGroupBy
    ? _.sortBy(items, (item) =>
        normalizeBooleanValue(get<string>(item, state.groupBy.fieldName, ''))
      )
    : sortArray(items, [state.groupBy.fieldName])
  // A stable sort of the groups' runs: each stays whole, and the values the order does not name
  // keep their order by name among themselves, before the others as in the list without groups.
  if (groupOrder) {
    items = sortItems(items, state.groupBy, !state.sortBy.column.isSortedDescending, groupOrder)
  }
  const groupNames: string[] = items.map((g) => {
    const value = get<string>(g, state.groupBy.fieldName, strings.NotSet)
    return isBooleanGroupBy ? normalizeBooleanValue(value) : value
  })
  const uniqueGroupNames: string[] = _.uniq(groupNames)
  const groups = (
    groupOrder ? uniqueGroupNames : uniqueGroupNames.sort((a, b) => (a > b ? 1 : -1))
  ).map((name, idx) => {
    const count = groupNames.filter((n) => n === name).length
    const group: IListGroup = {
      key: `Group_${idx}`,
      name: getGroupDisplayName(state.groupBy, name),
      startIndex: groupNames.indexOf(name, 0),
      count
    }
    return group
  })
  return { items, groups } as const
}

/**
 * The items the overview shows: those matching the search term in any column, narrowed by the
 * active filters. Shared by the list and the Excel export, so that the export holds what is shown.
 */
export function filterItems(context: IPortfolioOverviewContext) {
  const items = context.state.items.filter((item) => {
    return (
      context.state.columns.filter(
        (col) =>
          get(item, col?.fieldName, '').toLowerCase().indexOf(context.state.searchTerm) !== -1
      ).length > 0
    )
  })
  return applyActiveFilters(items, context)
}

/**
 * Filter data based on `searchTerm` and `activeFilters` (see `filterItems`). Also, create groups
 * based on `groupBy` field using `createGroups` function.
 */
export function useFilteredData(context: IPortfolioOverviewContext) {
  return createGroups(filterItems(context), context.state)
}
