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
 * The column menu of a `ListGrid` that sorts its own rows.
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
}
