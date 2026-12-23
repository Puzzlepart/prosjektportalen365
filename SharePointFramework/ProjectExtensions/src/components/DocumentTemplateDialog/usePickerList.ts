import { SearchBoxProps } from '@fluentui/react-components'
import {
  filterListItems,
  generateFilters,
  IFilterItemProps,
  IFilterPanelProps,
  IListColumn,
  IListGridColumnMenuProps,
  IListGridColumnMenuTarget,
  ListMenuItem,
  ResizeColumn,
  useListGridGroups,
  useListGridSort,
  useResultsAnnouncement
} from 'pp365-shared-library'
import strings from 'ProjectExtensionsStrings'
import { useCallback, useMemo, useState } from 'react'

/**
 * What a picker list in the document template dialog shows and how it reads its rows.
 */
export interface IPickerListOptions<T> {
  /**
   * The rows, in the order the list opens with (folders first, then by name).
   */
  items: T[]

  /**
   * The columns, a column that can be grouped by with `data.isGroupable`.
   */
  columns: IListColumn[]

  /**
   * The text a row shows in a column, which the search, the filters and the groups read.
   */
  textOf: (item: T, column: IListColumn) => string

  /**
   * A column's own order, where its text does not sort as it reads (a date by time).
   */
  compareFor?: (column: IListColumn) => ((a: T, b: T) => number) | undefined

  /**
   * Whether a row is a folder, kept before the files however the list is sorted, as SharePoint
   * keeps them.
   */
  isFolder?: (item: T) => boolean

  /**
   * The search box's placeholder, which also names it.
   */
  searchPlaceholder: string

  /**
   * The fields that get a filter in the filter panel; none leaves out the filters.
   */
  filterFields?: string[]
}

/**
 * The document template dialog's lists as every list has them (D78): a search box over the text
 * the rows show, filters where the screen has values to filter by, and the column menu on a
 * header's click or right click, which sorts both ways, takes the sort away when it is chosen
 * again, groups by a column whose values repeat and changes a column's width. Folders stay before
 * the files. A search or a filter tells its count to screen readers.
 *
 * @param options The rows, the columns and how they are read
 */
export function usePickerList<T>(options: IPickerListOptions<T>) {
  const { items, columns, textOf, compareFor, isFolder, searchPlaceholder, filterFields } = options
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false)

  const textRows = useMemo(
    () =>
      items.map((item) => ({
        ...Object.fromEntries(columns.map((column) => [column.fieldName, textOf(item, column)])),
        $item: item
      })),
    [items, columns, textOf]
  )
  const filteredItems = useMemo(
    () =>
      filterListItems(textRows, columns, searchTerm, activeFilters).map((row) => row.$item as T),
    [textRows, columns, searchTerm, activeFilters]
  )
  useResultsAnnouncement(filteredItems.length, items.length, searchTerm, activeFilters)

  const sort = useListGridSort(
    filteredItems as Record<string, any>[],
    columns,
    undefined,
    compareFor as any
  )
  const sortedItems = useMemo(
    () =>
      isFolder
        ? [
            ...sort.items.filter((item) => isFolder(item as T)),
            ...sort.items.filter((item) => !isFolder(item as T))
          ]
        : sort.items,
    [sort.items, isFolder]
  )
  const textFor = useCallback(
    (column: IListColumn) =>
      column.data?.isGroupable
        ? (item: Record<string, any>) => textOf(item as T, column)
        : undefined,
    [textOf]
  )
  const grouped = useListGridGroups(sortedItems, textFor)

  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()
  const openMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )
  // No «Grupper etter» where no column can be grouped by (the folders' list, with only a name).
  const canGroup = columns.some((column) => column.data?.isGroupable)
  const menuProps: IListGridColumnMenuProps = {
    menu,
    onDismiss: () => setMenu(undefined),
    onSort: sort.sortBy,
    onClearSort: sort.clearSort,
    groupBy: grouped.groupedBy,
    onGroupBy: canGroup ? grouped.onGroupBy : undefined
  }

  const searchBox: SearchBoxProps = {
    placeholder: searchPlaceholder,
    value: searchTerm,
    onChange: (_event, data) => setSearchTerm(data.value ?? '')
  }

  const filterColumns = useMemo(
    () => columns.filter((column) => filterFields?.includes(column.fieldName)),
    [columns, filterFields]
  )
  const filters = useMemo(
    () =>
      generateFilters(textRows, filterColumns).map((filter) => ({
        ...filter,
        items: filter.items.map((item) => ({
          ...item,
          selected: (activeFilters[filter.column.fieldName] ?? []).includes(item.value)
        }))
      })),
    [textRows, filterColumns, activeFilters]
  )
  const filterPanelProps: IFilterPanelProps | undefined = filterFields?.length
    ? {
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
    : undefined
  const farMenuItems = useMemo(
    () =>
      filterFields?.length
        ? [
            new ListMenuItem(null, strings.ShowHideFiltersLabel)
              .setIcon('Filter')
              .setOnClick(() => setIsFilterPanelOpen((open) => !open))
          ]
        : [],
    [filterFields]
  )

  return {
    items: grouped.items as T[],
    groups: grouped.groups,
    groupedBy: grouped.groupedBy,
    columns: sort.columns,
    openMenu,
    menuProps,
    searchBox,
    farMenuItems,
    filterPanelProps
  } as const
}
