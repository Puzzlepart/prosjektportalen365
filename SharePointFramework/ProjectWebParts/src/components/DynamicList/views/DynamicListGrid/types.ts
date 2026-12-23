import { IListColumn } from 'pp365-shared-library'

/**
 * The rows and columns of the dynamic list's table, and how its items open.
 */
export interface IDynamicListGridProps {
  /**
   * The columns, as `useListColumns` gives them (a library's view leaves out the title).
   */
  columns: IListColumn[]

  /**
   * The rows the search and the filters leave, in the list's order.
   */
  items: Record<string, any>[]

  /**
   * The number of rows before the search and the filters, told beside the number shown.
   */
  total?: number

  /**
   * The list is a document library: its folders come first, a row is named by its file name,
   * and a file's name opens the file.
   */
  isDocumentLibrary?: boolean

  /**
   * Opens an item, or a folder in a library, from the first column's link. Without it the first
   * column is no link.
   */
  onFirstColumnClick?: (item: Record<string, any>) => void

  /**
   * Told when there are no rows to show.
   */
  emptyMessage?: string

  /**
   * Told when the view shows no columns.
   */
  noColumnsMessage?: string

  /**
   * Class name for the table's provider, which the view sizes.
   */
  className?: string
}
