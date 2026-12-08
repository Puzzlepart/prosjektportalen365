import { useId } from '@fluentui/react-components'
import {
  IListColumn,
  IListGridColumnMenuTarget,
  ResizeColumn,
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
 * Component logic hook for `DynamicListGrid`: the rows sorted (by the first column at the start,
 * a library's folders first), the selection, which the list keeps as indexes into its rows for
 * the toolbar's actions, the sort on a header's click and the column menu on its right click,
 * each row's name for its check, the table's name, and the count a search or a filter leaves,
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

  const items = useMemo(
    () =>
      props.isDocumentLibrary
        ? [...sort.items.filter(isFolder), ...sort.items.filter((item) => !isFolder(item))]
        : sort.items,
    [sort.items, props.isDocumentLibrary]
  )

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
    items,
    columns: sort.columns,
    firstColumnKey: firstColumn?.key,
    selectedItems,
    onSelectionChange,
    onColumnHeaderClick: sort.toggleSort,
    onColumnHeaderContextMenu,
    onSort: sort.sortBy,
    menu,
    onDismissMenu,
    getRowName
  } as const
}
