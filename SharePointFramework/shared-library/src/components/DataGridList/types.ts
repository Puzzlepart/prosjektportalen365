import {
  DataGridProps,
  SortDirection,
  TableColumnDefinition,
  TableColumnId
} from '@fluentui/react-components'
import { ReactNode } from 'react'

/**
 * A column of a `DataGridList`: a Fluent UI v9 column definition plus the widths the grid sizes it
 * by. This is the shape the project list, the timeline list and the measurements dialog each
 * declared for themselves; `createDataGridColumns` produces it from an `IListColumn`.
 */
export interface IDataGridColumn<TItem = any> extends TableColumnDefinition<TItem> {
  /**
   * Narrowest the column may become, in pixels.
   */
  minWidth?: number

  /**
   * Width the column starts at, in pixels. Falls back to `minWidth`.
   */
  defaultWidth?: number
}

/**
 * Configures shared list rendering, sorting, sizing and controlled selection.
 */
export interface IDataGridListProps<TItem = any> {
  items: TItem[]

  /**
   * Columns, in display order.
   */
  columns: IDataGridColumn<TItem>[]

  /**
   * Identifies a row, for selection and React keys. Defaults to the row's index.
   */
  getRowId?: (item: TItem) => string | number

  /**
   * Whether the user may sort by clicking a header. Columns sort with their own `compare`. A
   * column whose `compare` takes no arguments (`() => 0`) is one the list does not sort by: Fluent
   * reads that from the function's `length`, and gives its header no sort button. A wrapper of
   * every column's `compare` must pass such a function on as it is, or a header without text
   * becomes a button with no name.
   */
  sortable?: boolean

  /**
   * Sort applied until the user picks another.
   */
  defaultSortState?: { sortColumn: string; sortDirection: SortDirection }

  /**
   * Whether rows can be selected, and how many at a time. Absent means no selection.
   */
  selectionMode?: 'single' | 'multiselect'

  /**
   * Ids of the rows currently selected, as `getRowId` names them.
   */
  selectedItems?: Iterable<string | number>

  /**
   * Called with the ids of the selected rows whenever the selection changes.
   */
  onSelectionChange?: (selectedItems: (string | number)[]) => void

  /**
   * Ids of the rows that stay selected and cannot be changed, such as what a template requires.
   * Tab into the grid starts at the first row not among them.
   */
  lockedItems?: Iterable<string | number>

  /**
   * Ids of the columns whose cells hold a control, such as a link to the item. Such a cell is a
   * group: the arrow keys pass it as a cell, Enter takes the focus to the control in it, and
   * Escape back. As a plain cell, a link at its start kept the arrow keys there (WCAG 2.1.1). Not
   * the first column: Tab enters the grid at its cell, which takes Tabster's attribute for that.
   */
  groupedColumns?: TableColumnId[]

  /**
   * The name of a row, such as its title, for the check that selects it: «Velg Agder 2025». A row
   * it gives no name keeps «Velg rad».
   */
  getRowName?: (item: TItem) => string | undefined

  /**
   * Whether the selection indicator stays subtle until hovered.
   */
  subtleSelection?: boolean

  /**
   * Whether the user may resize columns. Defaults to `true`.
   */
  resizableColumns?: boolean

  /**
   * Row height.
   */
  size?: DataGridProps['size']

  /**
   * Called when a row is double-clicked, which is how the v8 list "invoked" an item.
   */
  onRowDoubleClick?: (item: TItem) => void

  className?: string

  /**
   * Shown instead of the grid while there is nothing to show.
   */
  emptyContent?: ReactNode

  /**
   * Shares the container's width across the columns in proportion to their preferred widths, as
   * the v8 justified layout did, instead of starting each at its preferred width and letting the
   * grid overflow. Columns never go below their `minWidth`.
   */
  fitColumnsToContainer?: boolean
}
