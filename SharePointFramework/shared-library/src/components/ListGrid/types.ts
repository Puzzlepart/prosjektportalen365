import { useArrowNavigationGroup, useTableFeatures } from '@fluentui/react-components'
import { MouseEvent, ReactNode, RefObject } from 'react'
import { IListColumn } from '../../types'
import { useListSelection } from './useListSelection'

// Fluent does not export the types of its sizing state or of Tabster's attributes; these name them
// through the functions that return them.
type TableFeaturesState = ReturnType<typeof useTableFeatures>

/**
 * Lets the arrow keys change a column's width (Fluent's keyboard mode), started from the column
 * menu with the event of the item chosen: a column's width could only be dragged (WCAG 2.1.1).
 */
export type ResizeColumn = (event: MouseEvent<HTMLElement>) => void

/**
 * A group of the list's rows: `count` items from `startIndex` in `items`, shown under `name`. The
 * items of a group are contiguous, so whoever groups sorts by the group field first.
 */
export interface IListGroup {
  /**
   * Identifies the group; its collapse state is kept by this key.
   */
  key: string

  /**
   * Shown in the group's header row.
   */
  name: string

  /**
   * Index in `items` of the group's first item.
   */
  startIndex: number

  /**
   * Number of items in the group.
   */
  count: number

  /**
   * Whether the group starts collapsed.
   */
  isCollapsed?: boolean
}

/** Grid rows, sizing, grouping and controlled or internal selection options. */
export interface IListGridProps {
  /**
   * Names the grid for screen readers.
   */
  title?: string

  /**
   * Rows of the grid.
   */
  items: Record<string, any>[]

  /**
   * Columns, in display order.
   */
  columns: IListColumn[]

  /**
   * Groups of `items`. Without groups the grid is flat.
   */
  groups?: IListGroup[]

  /**
   * The field the rows are grouped by, where the grouping is by a column (the overviews' «Grupper
   * etter»). Its header shows it: an icon after the column's name, and a description that a screen
   * reader reads with the header.
   */
  groupedBy?: string

  /**
   * Show placeholder rows instead of the items while the data loads.
   */
  loading?: boolean

  /**
   * Render the rows in a compact height.
   */
  compact?: boolean

  /**
   * The rows' height, of Fluent's three (the project list's density). Overrides `compact`.
   */
  size?: 'extra-small' | 'small' | 'medium'

  /**
   * Share the grid's width across the columns in proportion to their preferred widths.
   */
  justified?: boolean

  /**
   * Whether a click on a column header opens a menu (the hub's column menu), which the header
   * then says (`aria-haspopup`) and is where the focus returns when the menu or a panel it
   * opened closes. A header that sorts (the program administration's) is a plain button.
   */
  headerOpensMenu?: boolean

  /**
   * Called on a click on a column header, with the element to place a menu by and a way to
   * change the column's width from the keyboard (none for a column without a resize handle).
   */
  onColumnHeaderClick?: (
    column: IListColumn,
    target: HTMLElement,
    resizeColumn?: ResizeColumn
  ) => void

  /**
   * Called on a right click on a column header, as `onColumnHeaderClick`; the hub opens the column
   * menu with both, and the dynamic list its sort menu (`ListGridColumnMenu`) with this alone.
   * Without it a right click is the browser's. With it the header is where the focus returns when
   * the menu closes.
   */
  onColumnHeaderContextMenu?: (
    column: IListColumn,
    target: HTMLElement,
    resizeColumn?: ResizeColumn
  ) => void

  /**
   * When it changes, the groups the user opened or closed go back to their `isCollapsed`: the
   * program administration passes its search, so that a search opens every group.
   */
  collapseStateKey?: string | number

  /**
   * Called with the selected items whenever the selection changes.
   */
  onSelectionChange?: (selectedItems: Record<string, any>[]) => void

  /**
   * `'none'` leaves out the checks and the selection by a click on a row, for a user who may only
   * look. `'single'` holds one row, for a list that picks a target (a folder): checking another
   * row unchecks the first, toggling the selected row again clears it, and there is no «Velg
   * alle». Its checks are square, as every list's (a radio until 2026-12-18). Defaults to
   * `'multiselect'`.
   */
  selectionMode?: 'multiselect' | 'single' | 'none'

  /**
   * Items that stay selected and cannot be changed (what a template requires): their checks show
   * checked and disabled, and selecting or clearing all leaves them selected. The same objects as
   * in `items`.
   */
  lockedItems?: Record<string, any>[]

  /**
   * Shows a row's check only while the row is hovered, focused or selected, as the project
   * timeline's list did: a list that is mostly read, and selected now and then.
   */
  subtleSelection?: boolean

  /**
   * Tab enters the table at the first row the user can change, not at the header's «Velg alle»:
   * from there the rows were reached only with the arrow keys, down through the column headers
   * (Puzzlepart/prosjektportalen365-testing#130). The arrow keys move from there as before.
   */
  enterAtFirstRow?: boolean

  /**
   * Called when a row is double-clicked, which is how a list «invokes» an item (the document
   * template dialog takes the template on).
   */
  onRowDoubleClick?: (item: Record<string, any>) => void

  /**
   * Shown in place of the table while there is nothing to show (and nothing loads).
   */
  emptyContent?: ReactNode

  /**
   * The selected items, kept by the caller: the grid shows these and reports a change through
   * `onSelectionChange` without keeping a selection of its own. Without it the grid keeps its own.
   */
  selectedItems?: Record<string, any>[]

  /**
   * Identifies a row across renders, for its React key: a row that moves (the project setup's
   * sections rank a selected item first) keeps its element, and the focus on its check goes with
   * it, as in Fluent's `DataGrid`. Defaults to the row's position, which a list whose rows stay
   * where they are can keep.
   */
  getRowId?: (item: Record<string, any>) => string | number

  /**
   * The name of a row for the check that selects it: «Velg Agder 2025». Defaults to the row's
   * `Title`; a row without one keeps «Velg rad».
   */
  getRowName?: (item: Record<string, any>) => string | undefined

  /**
   * Class name for the grid's container.
   */
  className?: string

  /**
   * A table inside a section, dialog or panel rather than a list page: without the margins a
   * list page gives the table, and scrolled sideways in its own box where its columns do not fit,
   * so it never draws outside what holds it (the status report's sections, the dialogs).
   */
  embedded?: boolean

  /**
   * Lets a column marked `isMultiline` wrap its text over several lines rather than cut it off at
   * one: the status report's sections show a note in full. The list pages keep one line.
   */
  wrapMultiline?: boolean

  /**
   * Renders a cell. Without it a cell shows what the column's `onRender` gives, else the item's
   * value of the column's `fieldName`, and text gets a title with the whole value, for a column
   * that cuts it off.
   */
  renderCell?: (item: Record<string, any>, index: number, column: IListColumn) => ReactNode

  /**
   * What a column shows under its name in its header (the status report column's section legend),
   * or null. It is decoration: the grid puts it beside the header's button, outside the button's
   * name and click, and hides it from assistive technology. A header without one stays as it was.
   */
  renderHeaderAddon?: (column: IListColumn) => ReactNode

  /**
   * The least width a column's data needs, in pixels without the cell's padding (as `minWidth`),
   * or undefined. The column is never narrower than this nor than its own `minWidth`. Read on
   * every render, since a column's data can arrive on the column object itself.
   */
  getColumnMinWidth?: (column: IListColumn) => number | undefined
}

/**
 * A row of the grid: a group's header, or an item with its index in `items`.
 */
export type ListGridEntry =
  | { type: 'group'; group: IListGroup; collapsed: boolean }
  | { type: 'item'; item: Record<string, any>; index: number }

/**
 * A cell as `ListGrid` renders it.
 */
export interface IListGridCell {
  /**
   * What the cell shows.
   */
  content: ReactNode

  /**
   * The whole text, for the cell's title, where the default renderer shows text.
   */
  title?: string

  /**
   * Whether the cell's text wraps over several lines rather than being cut off at one.
   */
  wraps: boolean
}

/**
 * What `useListGrid` gives `ListGrid` to render.
 */
export interface IListGridState {
  /**
   * Whether a click on a column header does something (sorts, opens a menu). Only then is the
   * header a button: one that does nothing would be announced as a button all the same.
   */
  headerInteractive: boolean

  /**
   * A row's cell in a column: its content, its title and whether it wraps.
   */
  getCell: (item: Record<string, any>, index: number, column: IListColumn) => IListGridCell

  /**
   * The props a column header's button takes when a click on it opens the column menu: it says
   * so (`aria-haspopup`) and is marked as where the focus returns. Empty otherwise.
   */
  headerMenuProps: Record<string, string>
  /**
   * The grid's container, measured for the justified layout.
   */
  containerRef: RefObject<HTMLDivElement>

  /**
   * The table, measured by Fluent's column sizing.
   */
  tableRef: TableFeaturesState['tableRef']

  /**
   * Fluent's column sizing: the widths and the resize handles.
   */
  columnSizing: TableFeaturesState['columnSizing_unstable']

  /**
   * A column header's sizing props, its resize handle named in the page's language.
   */
  getHeaderCellProps: (
    column: IListColumn
  ) => ReturnType<TableFeaturesState['columnSizing_unstable']['getTableHeaderCellProps']>

  /**
   * What a column's header shows under the column's name (`renderHeaderAddon`), or undefined when
   * it shows nothing there.
   */
  getHeaderAddon: (column: IListColumn) => ReactNode

  /**
   * Lets the arrow keys change a column's width, for the column menu; none for a column without a
   * resize handle.
   */
  resizeColumn: (column: IListColumn) => ResizeColumn | undefined

  /**
   * Whether the grid has groups.
   */
  isGrouped: boolean

  /**
   * The rows to render, in order.
   */
  entries: ListGridEntry[]

  /**
   * Whether every group is collapsed.
   */
  allCollapsed: boolean

  /**
   * Opens a collapsed group, or collapses an open one.
   */
  toggleCollapsed: (group: IListGroup) => void

  /**
   * Collapses every group, or opens them all when all are collapsed.
   */
  toggleAllCollapsed: () => void

  /**
   * Whether the rows can be selected (`selectionMode`).
   */
  selectable: boolean

  /**
   * Whether the selection holds one row (`selectionMode` `'single'`).
   */
  single: boolean

  /**
   * The row Tab enters the table at (`enterAtFirstRow`): the first on the screen the user can
   * change. None without it.
   */
  entryItem?: Record<string, any>

  /**
   * The selection.
   */
  selection: ReturnType<typeof useListSelection>

  /**
   * The name of the check that selects a row: «Velg» and the row's name, or «Velg rad».
   */
  selectRowLabel: (item: Record<string, any>) => string

  /**
   * Tabster's arrow key navigation across the grid.
   */
  arrowNavigation: ReturnType<typeof useArrowNavigationGroup>
}
