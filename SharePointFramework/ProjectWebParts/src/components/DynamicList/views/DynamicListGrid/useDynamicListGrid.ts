import { useId } from '@fluentui/react-components'
import {
  IListColumn,
  IListGridColumnMenuTarget,
  ResizeColumn,
  useListGridGroups,
  useListGridSort,
  useResultsAnnouncement
} from 'pp365-shared-library'
import * as strings from 'ProjectWebPartsStrings'
import { useCallback, useContext, useMemo, useState } from 'react'
import { DynamicListContext } from '../../context'
import { IDynamicListGridProps } from './types'

/**
 * Whether a row of a document library is a folder.
 */
const isFolder = (item: Record<string, any>) => item?.FSObjType === 1

/**
 * The text a row shows in a column, to group by: the list read gives a person's or a lookup's
 * title, several values joined, and a term field's labels split by semicolons.
 *
 * @param item The row
 * @param column The column
 */
function groupText(item: Record<string, any>, column: IListColumn): string {
  const value = item?.[column.fieldName]
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.map((v) => v?.Title ?? v).join(', ')
  if (typeof value === 'object') return value.Title ?? ''
  return String(value).split(';').filter(Boolean).join(', ')
}

/**
 * The text to group by a column with, for a column that can be grouped by.
 *
 * @param column The column
 */
function textFor(column: IListColumn) {
  return column.data?.isGroupable
    ? (item: Record<string, any>) => groupText(item, column)
    : undefined
}

/**
 * Component logic hook for `DynamicListGrid`: the rows sorted (by the first column at the start,
 * a library's folders first) and grouped by the column the menu groups by, the selection, which
 * the list keeps as indexes into its rows for the toolbar's actions, the column menu on a header's
 * click or right click (sort both ways, group, change the width), as the portfolio overview has
 * it, each row's name for its check, the table's name, and the count a search or a filter leaves,
 * told to screen readers (`useResultsAnnouncement`).
 */
export function useDynamicListGrid(props: IDynamicListGridProps) {
  const context = useContext(DynamicListContext)
  const fluentProviderId = useId('fp-dynamic-list-grid')
  useResultsAnnouncement(
    props.items.length,
    props.total ?? props.items.length,
    context.state.searchTerm,
    context.state.activeFilters
  )

  const firstColumn = props.columns[0]
  const sort = useListGridSort(
    props.items,
    props.columns,
    firstColumn && { fieldName: firstColumn.fieldName, descending: false }
  )

  const sortedItems = useMemo(
    () =>
      props.isDocumentLibrary
        ? [...sort.items.filter(isFolder), ...sort.items.filter((item) => !isFolder(item))]
        : sort.items,
    [sort.items, props.isDocumentLibrary]
  )
  const grouped = useListGridGroups(sortedItems, textFor)

  const listItems = context.state.data?.listItems
  const selectedItems = useMemo(
    () => (context.state.selectedItems ?? []).map((index) => listItems?.[index]).filter(Boolean),
    [context.state.selectedItems, listItems]
  )
  const onSelectionChange = useCallback(
    (selected: Record<string, any>[]) =>
      context.setState({
        selectedItems: selected
          .map((item) => (listItems ?? []).indexOf(item))
          .filter((index) => index !== -1)
      }),
    [context.setState, listItems]
  )

  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()
  const onColumnHeaderContextMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )
  const onDismissMenu = useCallback(() => setMenu(undefined), [])

  const getRowName = useCallback(
    (item: Record<string, any>) =>
      props.isDocumentLibrary ? (item?.FileLeafRef ?? item?.Title) : item?.Title,
    [props.isDocumentLibrary]
  )

  const title =
    context.props.title?.trim() || context.state.data?.listTitle || strings.DynamicList.ListTable

  return {
    fluentProviderId,
    title,
    items: grouped.items,
    groups: grouped.groups,
    groupedBy: grouped.groupedBy,
    onGroupBy: grouped.onGroupBy,
    columns: sort.columns,
    firstColumnKey: firstColumn?.key,
    selectedItems,
    onSelectionChange,
    // The column menu on a click too, as in the portfolio overview (D75).
    onColumnHeaderClick: onColumnHeaderContextMenu,
    onColumnHeaderContextMenu,
    onSort: sort.sortBy,
    onClearSort: sort.clearSort,
    menu,
    onDismissMenu,
    getRowName
  } as const
}
