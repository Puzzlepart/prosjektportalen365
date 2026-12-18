import { IListColumn } from '../../types'

/**
 * One item of a list shown on its own, its fields under its title.
 */
export interface IListItemViewProps {
  /**
   * The item, as the list read gives it. Without one, the view says there is none.
   */
  item?: Record<string, any>

  /**
   * The fields to show, in their order: the list's columns.
   */
  columns: IListColumn[]

  /**
   * Whether to show the item's title as a heading over its fields. Default `true`.
   */
  showTitle?: boolean
}
