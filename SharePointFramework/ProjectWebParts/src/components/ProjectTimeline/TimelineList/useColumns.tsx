import { Persona } from '@fluentui/react-components'
import { get } from '@microsoft/sp-lodash-subset'
import { formatShortDate, getUserPhoto, IListColumn, isGroupableType } from 'pp365-shared-library'
import { tryParseCurrency } from 'pp365-shared-library/lib/util/tryParseCurrency'
import React, { ReactNode, useContext, useMemo } from 'react'
import { ProjectTimelineContext } from '../context'

/**
 * A column's data type, in lower case, as the timeline's data gives it (`data.type`).
 *
 * @param column The column
 */
export function columnType(column: IListColumn): string {
  return String(column?.data?.type ?? '').toLowerCase()
}

/** Whether a field has a value to show. */
const hasValue = (value: unknown) => value !== null && value !== undefined && value !== ''

/**
 * What a timeline row's cell says, as text: a date in SharePoint's UI language, a whole number,
 * an amount, a person's or a lookup's title, else the value; empty without one. The list searches
 * and filters by it, so that both find what the cell shows.
 *
 * @param item The timeline row
 * @param column The column
 */
export function cellText(item: Record<string, any>, column: IListColumn): string {
  const value = get(item, column.fieldName, null)
  if (!hasValue(value)) return ''
  switch (columnType(column)) {
    case 'counter':
    case 'number':
      return String(parseInt(value))
    case 'date':
    case 'datetime':
      return formatShortDate(value)
    case 'currency':
      return tryParseCurrency(value)
    case 'user':
    case 'lookup':
      return value?.Title ?? ''
    default:
      return String(value)
  }
}

/**
 * A timeline row's cell: a person with their picture, or the cell's text, titled with it for a
 * column that cuts it off. The table lays it out.
 *
 * @param item The timeline row
 * @param column The column
 */
function renderCell(item: Record<string, any>, column: IListColumn): ReactNode {
  const value = get(item, column.fieldName, null)
  if (!hasValue(value)) return null
  if (columnType(column) === 'user') {
    return (
      <Persona
        title={value.Title}
        name={value.Title}
        size='small'
        // The name is beside the picture: read once, not twice (WCAG 1.1.1).
        avatar={{ 'aria-hidden': true, image: { src: getUserPhoto(value.EMail) } }}
      />
    )
  }
  const text = cellText(item, column)
  return <span title={text}>{text}</span>
}

/**
 * The timeline list's columns for the shared table: those the list defines, each keyed by its
 * field and rendered by its data type. The same columns while the list's are the same.
 */
export function useColumns(): IListColumn[] {
  const context = useContext(ProjectTimelineContext)
  const listColumns = context.state?.data?.listColumns
  return useMemo(
    () =>
      (listColumns ?? [])
        .filter((column) => column?.fieldName)
        .map((column) => ({
          ...column,
          key: column.fieldName,
          minWidth: column.minWidth ?? 100,
          // The timeline's list has no column configuration: a column groups by its field's type.
          data: { ...column.data, isGroupable: isGroupableType(columnType(column)) },
          onRender: (item: Record<string, any>) => renderCell(item, column)
        })),
    [listColumns]
  )
}
