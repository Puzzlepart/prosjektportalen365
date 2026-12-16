import { IListColumn } from '../../types'

/**
 * A page a column can show on, in the visibility field (the portfolio overview's columns).
 */
export interface IColumnFormVisibilityOption {
  value: string
  text: string
}

/**
 * The column's values as the panel saves them.
 */
export interface IColumnFormValues {
  id?: number
  sortOrder?: number
  name: string
  internalName: string
  /**
   * The managed property the column shows.
   */
  fieldName: string
  /**
   * How the column renders its values (`GtFieldDataType`).
   */
  renderAs: string
  dataTypeProperties?: Record<string, any>
  minWidth?: number
  maxWidth?: number
  /**
   * Whether the column can be grouped by; unset when the switch was not touched.
   */
  isGroupable?: boolean
  isRefinable?: boolean
  /**
   * The pages the column shows on, `['']` for none.
   */
  visibility: string[]
}

/**
 * What a list's save gets besides the values.
 */
export interface IColumnFormSaveContext {
  /**
   * The column edited, or none for a new one.
   */
  edited?: IListColumn
  /**
   * The widths the user did not change. A column without a minimum width of its own shows the
   * model's 100: sent back untouched, it stored 100 where the list had none.
   */
  isMinWidthUnchanged: boolean
  isMaxWidthUnchanged: boolean
  /**
   * Whether a change of how the column renders applies to every view (the aggregated overview's).
   */
  persistRenderGlobally: boolean
}

/**
 * The configuration list the column panel works on, as a list hands it: how its columns are
 * written, and the fields and texts it has. The portfolio overview's are the rows of
 * «Prosjektkolonner», the aggregated overview's those of «Prosjektinnholdskolonner».
 */
export interface IColumnFormList {
  /**
   * Writes the column, a new one to the list's view where the list has views, and hands back the
   * column as the list's model has it. A rejection is shown in the panel.
   */
  save: (values: IColumnFormValues, context: IColumnFormSaveContext) => Promise<IListColumn>

  /**
   * Deletes the column; false when the list kept it.
   */
  delete: (column: IListColumn) => Promise<boolean>

  /**
   * The display name's description, which says where the name shows.
   */
  displayNameDescription: string

  /**
   * The render field's description.
   */
  renderDescription: string

  /**
   * The question a deletion asks first.
   */
  deleteConfirmation: { title: string; subText: string }

  /**
   * The sort order's range, and whether it is kept once the column exists.
   */
  sortOrder: { min: number; max: number; lockedWhenEditing?: boolean }

  /**
   * The default width a new column gets, where the list gives one.
   */
  newColumnMaxWidth?: number

  /**
   * The pages a column can show on, where the list's columns choose theirs (the portfolio
   * overview's).
   */
  visibilityOptions?: IColumnFormVisibilityOption[]

  /**
   * Whether a column can be made one to filter on (the portfolio overview's).
   */
  refinable?: boolean

  /**
   * Whether a change of how an existing column renders can apply to every view (the aggregated
   * overview's).
   */
  persistRenderGlobally?: boolean

  /**
   * The category the list's columns belong to, shown and kept (the aggregated overview's data
   * source).
   */
  category?: string

  /**
   * The managed properties, from which a new column's internal name suggests its search property.
   */
  managedProperties?: string[]

  /**
   * Why the column cannot be deleted, besides the title column's reason.
   */
  deleteDisabledReason?: (column: IListColumn) => string | undefined
}

/**
 * The panel that adds or edits a column of a configuration list.
 */
export interface IColumnFormPanelProps {
  /**
   * Whether the panel shows.
   */
  open: boolean

  /**
   * The column edited, or none for a new one.
   */
  column?: IListColumn

  /**
   * The list the column belongs to, and what it offers.
   */
  list: IColumnFormList

  /**
   * The columns the list has, which a new column's search property may not be one of: two
   * columns on one property were mixed up in the overviews.
   */
  columns: IListColumn[]

  /**
   * The ids of columns deleted since the list was read.
   */
  deletedColumnIds?: number[]

  /**
   * Closes the panel.
   */
  onDismiss: () => void

  /**
   * The column is saved: the list puts it in its state.
   */
  onSaved: (column: IListColumn, isNew: boolean) => void

  /**
   * The column is deleted: the list takes it out of its state.
   */
  onDeleted: (columnId: number) => void
}
