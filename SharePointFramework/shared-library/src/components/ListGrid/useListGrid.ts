import {
  createTableColumn,
  TableColumnSizingOptions,
  useArrowNavigationGroup,
  useRestoreFocusTarget,
  useTableColumnSizing_unstable,
  useTableFeatures
} from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import { ReactNode, useCallback, useMemo, useRef, useState } from 'react'
import { IListColumn } from '../../types'
import { format } from '../../util/format'
import { nameColumnResizeHandle } from '../../util/nameColumnResizeHandle'
import { fitColumnWidths } from '../DataGridList/fitColumnWidths'
import { useContainerWidth } from '../DataGridList/useContainerWidth'
import {
  IListGridCell,
  IListGridProps,
  IListGridState,
  IListGroup,
  ListGridEntry,
  ResizeColumn
} from './types'
import { useListSelection } from './useListSelection'

/**
 * Width of Fluent's selection cell (`CELL_WIDTH` in `@fluentui/react-table`, not exported).
 */
export const SELECTION_CELL_WIDTH = 44

/**
 * Width of the cell that holds the groups' expand and collapse buttons.
 */
export const EXPANDER_CELL_WIDTH = 32

/**
 * Identifies a group for its collapse state. A new grouping reuses the keys (`Group_0`, ...), so
 * the name is part of it.
 */
function groupId(group: IListGroup) {
  return `${group.key}\u0000${group.name}`
}

/**
 * What a cell shows when the list gives no renderer of its own: the column's `onRender`, else
 * the item's value of the column's field.
 */
export function renderColumnValue(
  item: Record<string, any>,
  index: number,
  column: IListColumn
): ReactNode {
  if (column.onRender) return column.onRender(item, index, column)
  return column.fieldName ? item?.[column.fieldName] : null
}

/**
 * The larger of two widths, leaving out one that is not a number; undefined when neither is.
 */
function widerOf(width: number | undefined, other: number | undefined): number | undefined {
  if (!Number.isFinite(other)) return width
  if (!Number.isFinite(width)) return other
  return Math.max(width, other)
}

/**
 * Sizing options from the columns: each starts at its preferred width (`maxWidth`, else
 * `minWidth`) as in v8's fixed layout, or, justified, at its share of the grid's width, and is
 * never narrower than its least width (`leastWidths`, in the columns' order).
 */
function createColumnSizingOptions(
  columns: IListColumn[],
  leastWidths: Array<number | undefined>,
  justifiedWidth?: number
): TableColumnSizingOptions {
  const sized = columns.map((column, index) => ({
    ...createTableColumn({ columnId: column.key }),
    // A column that keeps its width (an icon's) takes no share of a justified grid.
    fixed: column.isResizable === false,
    minWidth: leastWidths[index],
    // Not below the minimum: Fluent takes a new ideal width as is for a column it already sizes.
    defaultWidth: widerOf(column.maxWidth ?? column.minWidth, leastWidths[index])
  }))
  if (justifiedWidth !== undefined) return fitColumnWidths(sized, justifiedWidth)
  return sized.reduce<TableColumnSizingOptions>(
    (options, column) => ({
      ...options,
      [column.columnId]: {
        minWidth: column.minWidth,
        defaultWidth: column.defaultWidth,
        idealWidth: column.defaultWidth
      }
    }),
    {}
  )
}

/**
 * Component logic hook for `ListGrid`: the column sizing, with the least widths the columns' data
 * needs, what a column's header shows under its name, the groups with their collapse state, the
 * rows to show and the selection.
 *
 * The groups' collapse state is the grid's own, started from each group's `isCollapsed`; the
 * user's choices are kept per group while the list is filtered or searched, until
 * `collapseStateKey` changes.
 */
export function useListGrid(props: IListGridProps): IListGridState {
  const { items, columns, groups, justified } = props
  const isGrouped = !!groups && groups.length > 0
  const selectable = props.selectionMode !== 'none'
  const single = props.selectionMode === 'single'

  const containerRef = useRef<HTMLDivElement>(null)
  const containerWidth = useContainerWidth(containerRef, justified)
  const fixedCellsWidth =
    (selectable ? SELECTION_CELL_WIDTH : 0) + (isGrouped ? EXPANDER_CELL_WIDTH : 0)
  // Each column's least width: its `minWidth`, raised to what its data needs where that is more
  // (the status report column's strip). The overview puts a column's data on the column object and
  // keeps the columns array, so the options are keyed on these widths, as text. Never on a
  // function made anew on each render: every new options object makes Fluent size the columns
  // and render again, and puts back the widths the user dragged.
  const leastWidths = columns.map((column) =>
    widerOf(column.minWidth, props.getColumnMinWidth?.(column))
  )
  const leastWidthsKey = leastWidths.join(',')
  // Keyed on what sizes the columns, not on the array: a list that builds its columns on every
  // render (the project list's) would otherwise have them sized again each time, and lose a width
  // the user dragged.
  const columnsKey = columns
    .map((column) => [column.key, column.minWidth, column.maxWidth, column.isResizable].join(':'))
    .join('|')
  const columnSizingOptions = useMemo(
    () =>
      createColumnSizingOptions(
        columns,
        leastWidths,
        justified ? containerWidth - fixedCellsWidth : undefined
      ),
    [columnsKey, leastWidthsKey, justified, containerWidth, fixedCellsWidth]
  )
  const tableColumns = useMemo(
    () => columns.map((column) => createTableColumn({ columnId: column.key })),
    [columnsKey]
  )
  const { columnSizing_unstable: columnSizing, tableRef } = useTableFeatures(
    { columns: tableColumns, items: [] },
    [
      useTableColumnSizing_unstable({
        columnSizingOptions,
        autoFitColumns: !!justified,
        containerWidthOffset: -fixedCellsWidth
      })
    ]
  )

  // The user's choices, kept with the key they were made under: under a new key there are none.
  const { collapseStateKey } = props
  const [collapseState, setCollapseState] = useState<{
    key: typeof collapseStateKey
    toggled: Record<string, boolean>
  }>({ key: collapseStateKey, toggled: {} })
  const toggled = collapseState.key === collapseStateKey ? collapseState.toggled : {}
  const setToggled = useCallback(
    (next: (previous: Record<string, boolean>) => Record<string, boolean>) =>
      setCollapseState((previous) => ({
        key: collapseStateKey,
        toggled: next(previous.key === collapseStateKey ? previous.toggled : {})
      })),
    [collapseStateKey]
  )
  const isCollapsed = useCallback(
    (group: IListGroup) => toggled[groupId(group)] ?? !!group.isCollapsed,
    [toggled]
  )
  const toggleCollapsed = useCallback(
    (group: IListGroup) =>
      setToggled((previous) => ({
        ...previous,
        [groupId(group)]: !(previous[groupId(group)] ?? !!group.isCollapsed)
      })),
    [setToggled]
  )
  const allCollapsed = isGrouped && groups.every(isCollapsed)
  const toggleAllCollapsed = useCallback(
    () =>
      setToggled((previous) => ({
        ...previous,
        ...Object.fromEntries(groups.map((group) => [groupId(group), !allCollapsed]))
      })),
    [groups, allCollapsed, setToggled]
  )

  const entries = useMemo<ListGridEntry[]>(() => {
    const itemEntry = (index: number): ListGridEntry => ({
      type: 'item',
      item: items[index],
      index
    })
    if (!isGrouped) return items.map((_item, index) => itemEntry(index))
    return groups.flatMap((group) => {
      const collapsed = isCollapsed(group)
      const header: ListGridEntry = { type: 'group', group, collapsed }
      if (collapsed) return [header]
      const indices = Array.from({ length: group.count }, (_value, n) => group.startIndex + n)
      return [header, ...indices.filter((index) => index < items.length).map(itemEntry)]
    })
  }, [items, groups, isGrouped, isCollapsed])

  const visibleItems = useMemo(
    () => entries.flatMap((entry) => (entry.type === 'item' ? [entry.item] : [])),
    [entries]
  )
  const selection = useListSelection(
    items,
    visibleItems,
    props.onSelectionChange,
    props.selectedItems,
    { single, locked: props.lockedItems }
  )

  // The rows a template requires come first in the project setup, and are passed over.
  const entryItem =
    props.enterAtFirstRow && selectable
      ? visibleItems.find((item) => !selection.isLocked(item))
      : undefined

  // One tab stop for the grid, the arrow keys between its checks, links and header buttons, as in
  // v8's list and Fluent's DataGrid.
  const arrowNavigation = useArrowNavigationGroup({ axis: 'grid' })

  // A header that opens the column menu says so, and is where the focus returns when the menu
  // or a panel it opened closes: the menu opens from state, with no trigger of Fluent's. A header
  // whose click sorts and whose right click opens a menu (the dynamic list's) is that place too,
  // without saying that a click opens a menu.
  const restoreFocusTarget = useRestoreFocusTarget()
  const headerMenuProps = props.headerOpensMenu
    ? { 'aria-haspopup': 'menu' as const, ...restoreFocusTarget }
    : props.onColumnHeaderContextMenu
      ? { ...restoreFocusTarget }
      : {}

  // The handle at a header's edge, named in the page's language: Fluent names it «Resize column»
  // and its value «… pixels», in English. A screen reader reads them once «Endre kolonnebredde»
  // in the column menu has put the focus on the handle. Shared with the dynamic list's table.
  const getHeaderCellProps = (column: IListColumn) => {
    const headerCellProps = columnSizing.getTableHeaderCellProps(column.key)
    // A column that keeps its width (an icon's, `isResizable` false) has no handle to name.
    if (column.isResizable === false) return { ...headerCellProps, aside: undefined }
    const width = columnSizing.getColumnWidths().find((c) => c.columnId === column.key)?.width ?? 0
    return nameColumnResizeHandle(headerCellProps, column.name, width)
  }

  // What renders nothing is undefined here, so a header without an addon keeps its markup and
  // styles exactly.
  const getHeaderAddon = (column: IListColumn): ReactNode => {
    const addon = props.renderHeaderAddon?.(column)
    return addon == null || typeof addon === 'boolean' ? undefined : addon
  }

  // For the column menu: the arrow keys then change the column's width, as a drag on its header's
  // edge does, and Enter or Escape hands the focus back to the header (WCAG 2.1.1). A column
  // without a handle (the last one, when the grid fills its width) cannot be resized at all.
  const resizeColumn = (column: IListColumn): ResizeColumn | undefined =>
    column.isResizable !== false && columnSizing.getTableHeaderCellProps(column.key).aside
      ? (event) => columnSizing.enableKeyboardMode(column.key)(event)
      : undefined

  // A header is a button only where its click sorts or opens a menu; every list page's does.
  const headerInteractive = !!(props.onColumnHeaderClick || props.onColumnHeaderContextMenu)

  // The default renderer gives text a title, for a column that cuts it off; a renderer of the
  // list's own decides that for itself.
  const getCell = (
    item: Record<string, any>,
    index: number,
    column: IListColumn
  ): IListGridCell => {
    const wraps = !!props.wrapMultiline && !!column.isMultiline
    if (props.renderCell) return { content: props.renderCell(item, index, column), wraps }
    const content = renderColumnValue(item, index, column)
    const isText = typeof content === 'string' || typeof content === 'number'
    return { content, title: isText ? String(content) : undefined, wraps }
  }

  // As «Velg rad» alone, every row's check read the same, and the down arrow in that column told
  // nothing (Puzzlepart/prosjektportalen365-testing#137).
  const selectRowLabel = (item: Record<string, any>) => {
    const name = String((props.getRowName ? props.getRowName(item) : item?.Title) ?? '').trim()
    return name ? format(strings.ListSelectNamedRowLabel, name) : strings.ListSelectRowLabel
  }

  return {
    headerInteractive,
    getCell,
    headerMenuProps,
    containerRef,
    tableRef,
    columnSizing,
    getHeaderCellProps,
    getHeaderAddon,
    resizeColumn,
    isGrouped,
    entries,
    allCollapsed,
    toggleCollapsed,
    toggleAllCollapsed,
    selectable,
    single,
    entryItem,
    selection,
    selectRowLabel,
    arrowNavigation
  }
}
