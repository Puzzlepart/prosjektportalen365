import { SearchBoxProps, useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import {
  filterListItems,
  generateFilters,
  IFilterItemProps,
  IFilterPanelProps,
  IListColumn,
  IListData,
  IListGridColumnMenuTarget,
  ListMenuItem,
  ResizeColumn,
  useColumnRenderComponentRegistry,
  useExportToExcel,
  useListGridSort,
  useResultsAnnouncement
} from 'pp365-shared-library'
import { MouseEvent, useCallback, useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import { groupIdeas, IdeaGroupBy } from '../ideaGroups'
import { isPlainClick } from '../ideaLocation'

/** A column's least width when the list gives it none. */
const DEFAULT_MIN_WIDTH = 120

/** A column's starting width when the list gives it none (`ListGrid` starts at `maxWidth`). */
const DEFAULT_WIDTH = 160

/**
 * The overview's columns: those of the list's default view, in its order (D27). Without them, the
 * list's columns less those the default view leaves out. Each at least 120 pixels wide and
 * starting at 160, unless the list says otherwise.
 *
 * @param list The idea list, as the shared list read gives it
 */
export function getOverviewColumns(list: IListData): IListColumn[] {
  if (!list) return []
  const columns = list.viewFieldNames?.length
    ? list.viewFieldNames
        .map((fieldName) => list.listColumns.find((column) => column.fieldName === fieldName))
        .filter(Boolean)
    : list.listColumns.filter(
        (column) => !(list.autoHiddenViewColumns ?? []).includes(column.fieldName)
      )
  return columns.map((column) => ({
    ...column,
    minWidth: column.minWidth || DEFAULT_MIN_WIDTH,
    maxWidth: column.maxWidth || DEFAULT_WIDTH
  }))
}

/**
 * Component logic hook for `IdeaOverview`: the open view's ideas in the list's default view's
 * columns, newest first as the view orders them. The search box and the filters narrow them,
 * which is told to screen readers; a header's click sorts them, and its menu on a right click
 * sorts both ways or changes the width with the arrow keys; the toolbar groups them by phase or
 * priority and exports what is shown to Excel. The title is the link that opens the idea.
 */
export function useIdeaOverview() {
  const context = useIdeaModuleContext()
  useColumnRenderComponentRegistry()
  const { view, process, list, props } = context
  const toasterId = useId('idea-overview-toaster')
  const exportItems = useExportToExcel(toasterId)

  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false)
  const [groupBy, setGroupBy] = useState<IdeaGroupBy>()

  const ideas = view?.ideas ?? []
  const columns = useMemo(() => getOverviewColumns(list), [list])
  const filteredIdeas = useMemo(
    () => filterListItems(ideas, columns, searchTerm, activeFilters),
    [ideas, columns, searchTerm, activeFilters]
  )
  useResultsAnnouncement(filteredIdeas.length, ideas.length, searchTerm, activeFilters)

  const initialSort = columns.some((column) => column.fieldName === 'Created')
    ? { fieldName: 'Created', descending: true }
    : undefined
  const sort = useListGridSort(filteredIdeas, columns, initialSort)
  const grouped = useMemo(
    () => groupIdeas(sort.items, groupBy, process),
    [sort.items, groupBy, process]
  )

  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()
  const onColumnHeaderContextMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )
  const onDismissMenu = useCallback(() => setMenu(undefined), [])

  /**
   * The idea's link: its address, and a plain click that opens it in the module.
   *
   * @param item The idea's row
   */
  const ideaLink = (item: Record<string, any>) => {
    const target = { processId: process.id, view: view.view.key, ideaId: item.Id }
    return {
      href: context.hrefFor(target),
      onClick: (event: MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainClick(event)) return
        event.preventDefault()
        context.navigate(target)
      }
    }
  }

  // The search box beside the toolbar, named by the text it shows.
  const searchBox: SearchBoxProps = {
    placeholder: strings.Idea.SearchPlaceholder,
    value: searchTerm,
    onChange: (_event, data) => setSearchTerm(data.value ?? '')
  }

  /** The filters of the view's ideas, each value checked as the active filters have it. */
  const filters = useMemo(
    () =>
      generateFilters(ideas, columns).map((filter) => ({
        ...filter,
        items: filter.items.map((item) => ({
          ...item,
          selected: (activeFilters[filter.column.fieldName] ?? []).includes(item.value)
        }))
      })),
    [ideas, columns, activeFilters]
  )

  const filterPanelProps: IFilterPanelProps = props.showFilters
    ? {
        open: isFilterPanelOpen,
        filters,
        onClose: () => setIsFilterPanelOpen(false),
        onFilterChange: (column: IListColumn, selectedItems: IFilterItemProps[]) =>
          setActiveFilters((previous) => {
            const next = { ...previous }
            if (selectedItems.length > 0) {
              next[column.fieldName] = selectedItems.map((item) => item.value)
            } else {
              delete next[column.fieldName]
            }
            return next
          })
      }
    : undefined

  /** Exports what the overview shows, in its order, under the view's name. */
  const exportToExcel = () =>
    exportItems(() => grouped.items, columns, {
      name: process.title,
      fileNamePart: view.view.title
    })

  const menuItems = [
    new ListMenuItem(null, strings.Idea.GroupByLabel)
      .setIcon('GroupList')
      .setItems(
        [
          new ListMenuItem(strings.Idea.GroupByNone)
            .makeCheckable({ name: 'groupBy', value: 'none' })
            .setOnClick(() => setGroupBy(undefined)),
          new ListMenuItem(strings.Idea.GroupByPhase)
            .makeCheckable({ name: 'groupBy', value: 'phase' })
            .setOnClick(() => setGroupBy('phase')),
          new ListMenuItem(strings.Idea.GroupByPriority)
            .makeCheckable({ name: 'groupBy', value: 'priority' })
            .setOnClick(() => setGroupBy('priority'))
        ],
        { groupBy: [groupBy ?? 'none'] }
      ),
    new ListMenuItem(null, strings.ExcelExportButtonLabel)
      .setIcon('ExcelLogoInverse')
      .setOnClick(exportToExcel)
      .setDisabled(grouped.items.length === 0)
      .setStyle({ color: '#10793F' })
      .setHidden(!props.showExcelExportButton),
    new ListMenuItem(null, strings.FilterText)
      .setIcon('Filter')
      .setOnClick(() => setIsFilterPanelOpen(!isFilterPanelOpen))
      .setHidden(!props.showFilters)
  ]

  return {
    title: view?.view.title,
    toasterId,
    searchBox,
    menuItems,
    filterPanelProps,
    hasIdeas: ideas.length > 0,
    items: grouped.items,
    groups: grouped.groups,
    columns: sort.columns,
    linkColumnKey: columns.find((column) => column.fieldName === 'Title')?.key,
    ideaLink,
    onColumnHeaderClick: sort.toggleSort,
    onColumnHeaderContextMenu,
    onSort: sort.sortBy,
    menu,
    onDismissMenu
  } as const
}
