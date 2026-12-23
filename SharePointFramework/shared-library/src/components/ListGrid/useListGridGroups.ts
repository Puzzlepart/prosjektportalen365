import strings from 'SharedLibraryStrings'
import { useCallback, useMemo, useState } from 'react'
import { IListColumn } from '../../types'
import { IListGroup } from './types'

/**
 * The field types a list without a column configuration can group by: those whose values repeat
 * across rows. Not a note, a link, a date or a number, where nearly every row is a group of its
 * own, and not a yes/no, which reads as `true` and `false`.
 */
const GROUPABLE_TYPES = new Set([
  'text',
  'choice',
  'multichoice',
  'lookup',
  'lookupmulti',
  'user',
  'usermulti',
  'taxonomyfieldtype',
  'taxonomyfieldtypemulti',
  'tags'
])

/**
 * Whether a column of this field type can be grouped by, where no configuration says.
 *
 * @param type The field's type, SharePoint's (`TypeAsString`) or a column's data type
 */
export function isGroupableType(type: string | undefined): boolean {
  return GROUPABLE_TYPES.has(String(type ?? '').toLowerCase())
}

/**
 * The text a row of a SharePoint list shows in a column, to group by: the list read gives a
 * person's or a lookup's title, several values joined, and a term field's labels split by
 * semicolons.
 *
 * @param item The row, as the shared list read gives it
 * @param column The column
 */
export function getListItemGroupText(item: Record<string, any>, column: IListColumn): string {
  const value = item?.[column.fieldName]
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.map((v) => v?.Title ?? v).join(', ')
  if (typeof value === 'object') return value.Title ?? ''
  return String(value).split(';').filter(Boolean).join(', ')
}

/**
 * `useListGridGroups`' `textFor` for the rows of a SharePoint list: the text to group by a column
 * with, for a column that can be grouped by (`data.isGroupable`).
 *
 * @param column The column
 */
export function getListItemGroupTextFor(column: IListColumn) {
  return column.data?.isGroupable
    ? (item: Record<string, any>) => getListItemGroupText(item, column)
    : undefined
}

/**
 * Rows grouped by the text a column shows, as the portfolio overview groups its rows: the groups
 * in Norwegian order with «Ikke satt» last, each named by the column and the text, and the rows in
 * each in the order they came in.
 *
 * @param items The rows, sorted
 * @param column The column to group by
 * @param textOf The text a row shows in the column
 */
export function groupListItems<T>(
  items: T[],
  column: IListColumn,
  textOf: (item: T) => string
): { items: T[]; groups: IListGroup[] } {
  const byText = new Map<string, T[]>()
  for (const item of items) {
    const text = (textOf(item) ?? '').trim()
    byText.set(text, [...(byText.get(text) ?? []), item])
  }
  const texts = [...byText.keys()].sort((a, b) => {
    if (!a || !b) return a ? -1 : b ? 1 : 0
    return a.localeCompare(b, 'nb')
  })
  let startIndex = 0
  const groups = texts.map<IListGroup>((text) => {
    const count = byText.get(text).length
    const group = {
      key: `${column.key}:${text}`,
      name: `${column.name}: ${text || strings.ListGroupNotSetLabel}`,
      startIndex,
      count
    }
    startIndex += count
    return group
  })
  return { items: texts.flatMap((text) => byText.get(text)), groups }
}

/**
 * Grouping by a column from the column menu (`ListGridColumnMenu`'s `onGroupBy`), as the
 * overviews group: by the text a row shows in the column, grouping by the column grouped by
 * already taking the grouping away. Hand the result's `groups` and `groupedBy` to `ListGrid`, and
 * `groupedBy` and `onGroupBy` to the menu.
 *
 * @param items The rows, sorted
 * @param textFor The text a row shows in a column, or nothing for a column not to group by
 */
export function useListGridGroups<T>(
  items: T[],
  textFor: (column: IListColumn) => ((item: T) => string) | undefined
) {
  const [groupBy, setGroupBy] = useState<IListColumn>()
  const grouped = useMemo(() => {
    const text = groupBy && textFor(groupBy)
    return text ? groupListItems(items, groupBy, text) : { items, groups: undefined }
  }, [items, groupBy, textFor])
  const onGroupBy = useCallback(
    (column: IListColumn) =>
      setGroupBy((current) => (current?.fieldName === column.fieldName ? undefined : column)),
    []
  )
  return {
    items: grouped.items,
    groups: grouped.groups as IListGroup[] | undefined,
    groupedBy: groupBy?.fieldName,
    onGroupBy
  }
}
