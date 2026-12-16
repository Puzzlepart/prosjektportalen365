import { ComboboxProps } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import { useState } from 'react'
import { useTelemetry } from '../../telemetry'
import { IListColumn } from '../../types'
import { findColumnUsingProperty } from '../../util/columnIdentity'
import { format } from '../../util/format'
import { IColumnFormPanelProps, IColumnFormValues } from './types'
import { useEditableColumn } from './useEditableColumn'

/** A column of a configuration list, with the id of its row. */
type ListColumnWithId = IListColumn & { id?: number }

/**
 * Component logic hook for `ColumnFormPanel`: the column the form edits, what may be saved and
 * deleted and why not, and the save and delete through the list, whose refusals the panel shows.
 *
 * @param props The panel's props
 */
export function useColumnFormPanel(props: IColumnFormPanelProps) {
  const { list } = props
  const edited = props.column as ListColumnWithId | undefined
  const { column, setColumn, setColumnData, isEditing } = useEditableColumn(
    props.column,
    props.open,
    list.newColumnMaxWidth
  )
  const [persistRenderGlobally, setPersistRenderGlobally] = useState(false)
  // A save or delete writes to the hub, where SharePoint enforces the permission. A user whose
  // menu was enabled but who lacks that permission gets a rejection here, and must be told rather
  // than left looking at a panel that did nothing.
  const [saveError, setSaveError] = useState<Error>(null)
  const telemetry = useTelemetry()

  /**
   * Tells the user that the list refused a save or a delete, and counts the refusal for usage
   * statistics, once, by the error's code.
   *
   * @param error What the list answered, or the error made for a delete it refused
   */
  const onSaveFailed = (error: Error) => {
    telemetry.trackError(error)
    setSaveError(error)
  }

  /**
   * The column of the list that already shows the managed property given for a new column. Two
   * columns on one property were mixed up in the overviews, so a new one may not take it.
   */
  const columnUsingProperty = isEditing
    ? undefined
    : findColumnUsingProperty(column.get('fieldName'), props.columns, props.deletedColumnIds)
  const propertyInUseMessage = columnUsingProperty
    ? format(strings.ColumnFormSearchPropertyInUseMessage, columnUsingProperty.name)
    : undefined

  /**
   * The pages the column shows on, and their names for the closed field: a multiselect combobox
   * shows only its placeholder by itself. A column shown on none keeps `['']`.
   */
  const visibility: string[] = (column.get('data')?.visibility ?? []).filter(Boolean)
  const visibilityText = (list.visibilityOptions ?? [])
    .filter((option) => visibility.includes(option.value))
    .map((option) => option.text)
    .join(', ')
  const onVisibilityChange: ComboboxProps['onOptionSelect'] = (_event, data) => {
    setColumnData('visibility', data.selectedOptions.length === 0 ? [''] : data.selectedOptions)
  }

  /**
   * Whether the column can be grouped by. The switch keeps its choice in `isGroupable`, which save
   * reads; until then it shows what the column has.
   */
  const isGroupable = !!(column.get('isGroupable') ?? column.get('data')?.isGroupable)
  const isRefinable = !!column.get('isRefinable')

  /**
   * Why the column cannot be deleted, when it cannot: the title column, which the lists depend
   * on, and what the list gives (a locked column).
   */
  const deleteDisabledReason = !edited
    ? undefined
    : edited.fieldName === 'Title'
      ? strings.ColumnFormTitleColumnDeleteDisabledReason
      : list.deleteDisabledReason?.(edited)
  const isDeleteDisabled = !!deleteDisabledReason

  /**
   * Internal name, managed property and display name of at least two characters each, and a
   * managed property no other column shows.
   */
  const isSaveDisabled =
    (column.get('internalName') ?? '').length < 2 ||
    (column.get('fieldName') ?? '').length < 2 ||
    (column.get('name') ?? '').length < 2 ||
    !!columnUsingProperty

  /**
   * Closes the panel, forgetting a refusal it showed.
   */
  const onDismiss = () => {
    setSaveError(null)
    props.onDismiss()
  }

  /**
   * Saves the column through the list and hands the saved column on; a refusal shows in the panel.
   */
  const onSave = async () => {
    if (columnUsingProperty) return
    setSaveError(null)
    const data = column.get('data') ?? {}
    const values: IColumnFormValues = {
      id: column.get('id'),
      sortOrder: column.get('sortOrder'),
      name: column.get('name'),
      internalName: column.get('internalName'),
      fieldName: column.get('fieldName'),
      renderAs: data.renderAs ?? 'Text',
      dataTypeProperties: data.dataTypeProperties,
      minWidth: column.get('minWidth'),
      maxWidth: column.get('maxWidth'),
      isGroupable: column.get('isGroupable'),
      isRefinable: column.get('isRefinable'),
      visibility: data.visibility ?? []
    }
    let saved: IListColumn
    try {
      saved = await list.save(values, {
        edited,
        isMinWidthUnchanged: isEditing && column.get('minWidth') === edited.minWidth,
        isMaxWidthUnchanged: isEditing && column.get('maxWidth') === edited.maxWidth,
        persistRenderGlobally
      })
    } catch (error) {
      onSaveFailed(error)
      return
    }
    props.onSaved(saved, !isEditing)
  }

  /**
   * Deletes the column through the list and hands its id on; a refusal shows in the panel.
   */
  const onDeleteColumn = async () => {
    if (isDeleteDisabled || !edited) return
    setSaveError(null)
    let isDeleted: boolean
    try {
      isDeleted = await list.delete(edited)
    } catch (error) {
      onSaveFailed(error)
      return
    }
    if (!isDeleted) {
      onSaveFailed(new Error(strings.ColumnFormDeleteErrorText))
      return
    }
    props.onDeleted(edited.id)
  }

  /**
   * Fills in the search property from the internal name, where the list knows a managed property
   * that starts with it and none is given yet.
   */
  const findMatchingSearchProperty = () => {
    const internalName: string = column.get('internalName') ?? ''
    if (internalName.length <= 3 || !list.managedProperties) return
    const property = list.managedProperties.find((p) => p.startsWith(internalName))
    if (property && !column.get('fieldName')) setColumn('fieldName', property)
  }

  return {
    column,
    setColumn,
    setColumnData,
    isEditing,
    isSaveDisabled,
    propertyInUseMessage,
    isDeleteDisabled,
    deleteDisabledReason,
    visibility,
    visibilityText,
    onVisibilityChange,
    isGroupable,
    isRefinable,
    persistRenderGlobally,
    setPersistRenderGlobally,
    saveError,
    onDismiss,
    onSave,
    onDeleteColumn,
    findMatchingSearchProperty
  } as const
}
