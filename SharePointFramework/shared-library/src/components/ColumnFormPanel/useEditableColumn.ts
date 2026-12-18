import { useEffect, useState } from 'react'
import { IListColumn } from '../../types'

/**
 * The column as the form edits it, by its fields' names.
 */
export type EditableColumn = Map<string, any>

/**
 * A new column's values.
 *
 * @param maxWidth The default width the list gives a new column
 */
function newColumn(maxWidth?: number): EditableColumn {
  return new Map<string, any>([
    ['name', ''],
    ['internalName', ''],
    ['fieldName', ''],
    ['sortOrder', 100],
    ['minWidth', 100],
    ...(maxWidth ? [['maxWidth', maxWidth] as [string, any]] : []),
    ['data', { visibility: [] }]
  ])
}

/**
 * An existing column's values, as the form edits them.
 *
 * @param column The column
 */
function toEditable(column: IListColumn): EditableColumn {
  const model = column as IListColumn & Record<string, any>
  return new Map<string, any>([
    ['id', model.id],
    ['key', model.key],
    ['fieldName', model.fieldName],
    ['name', model.name],
    ['minWidth', model.minWidth],
    ['maxWidth', model.maxWidth],
    ['sortOrder', model.sortOrder],
    ['internalName', model.internalName],
    ['iconName', model.iconName],
    ['dataType', model.dataType],
    ['isRefinable', model.isRefinable],
    ['data', model.data]
  ])
}

/**
 * The column the form edits: the given one's values, or a new column's, set again whenever the
 * panel opens for another; and its setters, for a field and for a field of its `data`.
 *
 * @param column The column edited, or none for a new one
 * @param open Whether the panel shows
 * @param newColumnMaxWidth The default width a new column gets
 */
export function useEditableColumn(
  column: IListColumn | undefined,
  open: boolean,
  newColumnMaxWidth?: number
) {
  const [editable, setEditable] = useState<EditableColumn>(() => newColumn(newColumnMaxWidth))
  const isEditing = !!column

  useEffect(() => {
    setEditable(column ? toEditable(column) : newColumn(newColumnMaxWidth))
  }, [column, open])

  /**
   * Sets a field of the column.
   */
  const setColumn = (key: string, value: any) => {
    setEditable((previous) => new Map(previous).set(key, value))
  }

  /**
   * Sets a field of the column's `data`.
   */
  const setColumnData = (key: string, value: any) => {
    setEditable((previous) =>
      new Map(previous).set('data', { ...previous.get('data'), [key]: value })
    )
  }

  return { column: editable, setColumn, setColumnData, isEditing } as const
}
