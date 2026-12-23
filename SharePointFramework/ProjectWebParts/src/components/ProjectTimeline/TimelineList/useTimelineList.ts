import { SearchBoxProps, useId } from '@fluentui/react-components'
import SPDataAdapter from 'data/SPDataAdapter'
import strings from 'ProjectWebPartsStrings'
import {
  filterListItems,
  format,
  generateFilters,
  IFilterItemProps,
  IFilterPanelProps,
  IListColumn,
  IListGridColumnMenuTarget,
  ResizeColumn,
  useListGridGroups,
  useListGridSort,
  useListItemActions,
  useNotify,
  useResultsAnnouncement
} from 'pp365-shared-library'
import { useCallback, useContext, useMemo, useState } from 'react'
import resource from 'SharedResources'
import { ProjectTimelineContext } from '../context'
import { cellText, columnType, useColumns } from './useColumns'
import { useToolbarItems } from './useToolbarItems'

/** A row with the text each of its cells shows, for the search and the filters. */
type TextRow = Record<string, string> & { $item: Record<string, any> }

/**
 * A column's own order, where the field's value does not read as it sorts: numbers and amounts
 * by value, dates by time, a person or a lookup by title. None for text, which the shared sort
 * reads.
 *
 * @param column The column
 */
function compareFor(column: IListColumn) {
  const field = (item: Record<string, any>) => item?.[column.fieldName]
  switch (columnType(column)) {
    case 'number':
    case 'counter':
    case 'currency':
      return (a: Record<string, any>, b: Record<string, any>) =>
        (parseFloat(field(a)) || 0) - (parseFloat(field(b)) || 0)
    case 'date':
    case 'datetime':
      return (a: Record<string, any>, b: Record<string, any>) =>
        (new Date(field(a)).getTime() || 0) - (new Date(field(b)).getTime() || 0)
    case 'user':
    case 'lookup':
      return (a: Record<string, any>, b: Record<string, any>) =>
        (field(a)?.Title ?? '').localeCompare(field(b)?.Title ?? '', 'nb')
  }
  return undefined
}

/**
 * The text to group by a column with, as the cell shows it, for a column that can be grouped by.
 *
 * @param column The column
 */
function groupTextFor(column: IListColumn) {
  return column.data?.isGroupable
    ? (item: Record<string, any>) => cellText(item, column)
    : undefined
}

/**
 * Component logic hook for `TimelineList`, the project timeline's list on the shared list shell
 * (D52): its title, a search box and filters over the text its cells show, which is told to
 * screen readers; sorted by title until the user sorts, a header's menu on a click or a right
 * click, as in the portfolio overview (D75), sorts both ways, groups by the text the cells show,
 * or changes the width with the arrow keys; new, edit and delete through the
 * shared hook on the hub's timeline content, deletion asked about first and its outcome told in
 * a toast. The selection is the timeline's state, by the rows themselves.
 */
export function useTimelineList() {
  const context = useContext(ProjectTimelineContext)
  const fluentProviderId = useId('fp-timeline-list')
  const toasterId = useId('timeline-list-toaster')
  const notify = useNotify(toasterId)
  const title = resource.Lists_TimelineContent_Title
  const columns = useColumns()

  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false)

  const listItems = context.state.data?.listItems
  const textRows = useMemo<TextRow[]>(
    () =>
      (listItems ?? []).map(
        (item) =>
          ({
            ...Object.fromEntries(
              columns.map((column) => [column.fieldName, cellText(item, column)])
            ),
            $item: item
          }) as TextRow
      ),
    [listItems, columns]
  )
  const filteredItems = useMemo(
    () => filterListItems(textRows, columns, searchTerm, activeFilters).map((row) => row.$item),
    [textRows, columns, searchTerm, activeFilters]
  )
  useResultsAnnouncement(filteredItems.length, textRows.length, searchTerm, activeFilters)

  const sort = useListGridSort(
    filteredItems,
    columns,
    { fieldName: 'Title', descending: false },
    compareFor
  )

  const grouped = useListGridGroups(sort.items, groupTextFor)

  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()
  const onColumnHeaderContextMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )
  const onDismissMenu = useCallback(() => setMenu(undefined), [])

  const newItemProperties = useMemo(
    () => ({
      GtSiteIdLookupId: context.state.data?.projectId,
      ...(context.state.data?.timelineContentTypeId && {
        ContentTypeId: context.state.data.timelineContentTypeId
      })
    }),
    [context.state.data?.projectId, context.state.data?.timelineContentTypeId]
  )
  const actions = useListItemActions({
    web: SPDataAdapter.portalDataService?.web,
    listName: title,
    newItemProperties,
    notify
  })

  const selectedItems = context.state.selectedItems ?? []
  const toggleFilterPanel = useCallback(() => setIsFilterPanelOpen((open) => !open), [])
  const { menuItems, farMenuItems } = useToolbarItems({ actions, selectedItems, toggleFilterPanel })

  const searchBox: SearchBoxProps = {
    placeholder: format(strings.DynamicList.SearchIn, title.toLowerCase()),
    value: searchTerm,
    onChange: (_event, data) => setSearchTerm(data.value ?? '')
  }

  /** The filters of the list's rows, by the text the cells show, checked as the active ones. */
  const filters = useMemo(
    () =>
      generateFilters(textRows, columns).map((filter) => ({
        ...filter,
        items: filter.items.map((item) => ({
          ...item,
          selected: (activeFilters[filter.column.fieldName] ?? []).includes(item.value)
        }))
      })),
    [textRows, columns, activeFilters]
  )

  const filterPanelProps: IFilterPanelProps = {
    open: isFilterPanelOpen,
    filters,
    onClose: () => setIsFilterPanelOpen(false),
    onFilterChange: (column: IListColumn, selected: IFilterItemProps[]) =>
      setActiveFilters((previous) => {
        const next = { ...previous }
        if (selected.length > 0) next[column.fieldName] = selected.map((item) => item.value)
        else delete next[column.fieldName]
        return next
      })
  }

  return {
    fluentProviderId,
    toasterId,
    title,
    searchBox,
    menuItems,
    farMenuItems,
    filterPanelProps,
    hideCommands: !context.props.showTimelineListCommands,
    items: grouped.items,
    groups: grouped.groups,
    groupedBy: grouped.groupedBy,
    onGroupBy: grouped.onGroupBy,
    columns: sort.columns,
    selectedItems,
    onSelectionChange: (selected: Record<string, any>[]) =>
      context.setState({ selectedItems: selected }),
    onColumnHeaderClick: onColumnHeaderContextMenu,
    onColumnHeaderContextMenu,
    onSort: sort.sortBy,
    onClearSort: sort.clearSort,
    menu,
    onDismissMenu,
    confirmDialog: actions.confirmDialog
  } as const
}
