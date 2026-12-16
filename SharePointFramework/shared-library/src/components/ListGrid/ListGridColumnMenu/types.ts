import { IListColumn } from '../../../types'
import { ResizeColumn } from '../types'

/**
 * The column menu that is open: its column, the header it opened at, and the keyboard's way to
 * change the column's width (none for a column without a handle to drag).
 */
export interface IListGridColumnMenuTarget {
  /**
   * The column the menu is for.
   */
  column: IListColumn

  /**
   * The column's header, which the menu is placed by.
   */
  target: HTMLElement

  /**
   * Lets the arrow keys change the column's width, as `ListGrid` hands it with the right click.
   */
  resizeColumn?: ResizeColumn
}

/**
 * The commands under «Kolonneinnstillinger», for a list whose columns can be changed (the hub's
 * overviews): edit the column, show or hide the view's columns, and add a column.
 */
export interface IListGridColumnSettings {
  /**
   * Whether the user may change the list's columns. Without it the commands show, disabled: the
   * columns are kept on the hub, where SharePoint has the last word.
   */
  canManage: boolean

  /**
   * The view's columns cannot be changed here (a program view, or a web part with its columns
   * locked): showing or hiding them and adding one are disabled.
   */
  locked?: boolean

  /**
   * Why the column's settings cannot be opened, when they cannot (a column the view does not
   * have, or columns locked): the settings show disabled, with the reason as their title.
   */
  disabledReason?: (column: IListColumn) => string | undefined

  /**
   * Opens the column's settings.
   */
  onEdit: (column: IListColumn) => void

  /**
   * Opens the panel that shows, hides and orders the view's columns.
   */
  onShowHide: () => void

  /**
   * Opens the panel for a new column.
   */
  onAdd: () => void

  /**
   * The header that adds a column («Legg til kolonne»), whose menu holds only adding a column and
   * showing or hiding the view's columns.
   */
  isAddColumn?: (column: IListColumn) => boolean
}

/**
 * One of a column's own sort orders (the portfolio overview's custom sorts), by its name.
 */
export interface IListGridCustomSort {
  name: string
}

/**
 * The column menu of a `ListGrid`, the same for every list: each list chooses its commands by
 * what it passes. Every list sorts and resizes; the hub's overviews also sort by a column's own
 * orders, group, and change their columns.
 */
export interface IListGridColumnMenuProps {
  /**
   * The open menu, or none when it is closed.
   */
  menu?: IListGridColumnMenuTarget

  /**
   * Sorts by the column, ascending or descending.
   */
  onSort: (column: IListColumn, descending: boolean) => void

  /**
   * Closes the menu: a choice was made, or the user left it.
   */
  onDismiss: () => void

  /**
   * The name of the column's own sort order in force, which the menu checks in place of a
   * direction.
   */
  customSort?: string

  /**
   * Sorts by one of the column's own orders (`column.data.customSorts`), offered where the column
   * has any.
   */
  onCustomSort?: (column: IListColumn, customSort: IListGridCustomSort) => void

  /**
   * The field the list is grouped by, which the menu checks.
   */
  groupBy?: string

  /**
   * Groups the list by the column: offered where the list groups, and enabled where the column
   * can be grouped by (`column.data.isGroupable`).
   */
  onGroupBy?: (column: IListColumn) => void

  /**
   * The commands under «Kolonneinnstillinger», for a list whose columns can be changed.
   */
  columnSettings?: IListGridColumnSettings
}
