import { IListColumn } from 'pp365-shared-library'

/**
 * A status report section's rows and the list view's columns.
 */
export interface ISectionListGridProps {
  /**
   * The rows, each field's value as the text SharePoint shows (`FieldValuesAsText`).
   */
  items: Record<string, any>[]

  /**
   * The list view's columns, each with its field's type in `data.type`.
   */
  columns: IListColumn[]
}
