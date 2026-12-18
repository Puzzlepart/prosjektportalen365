import {
  IListColumn,
  IListGridColumnMenuTarget,
  isGroupableType,
  ResizeColumn,
  useListGridGroups,
  useListGridSort
} from 'pp365-shared-library'
import { useCallback, useMemo, useState } from 'react'
import { blanksLast, sectionColumnType, sectionCompareFor } from './sectionSort'
import { ISectionListGridProps } from './types'

/**
 * The text to group by a column with, for a column that can be grouped by: the cell's text.
 *
 * @param column The column
 */
function textFor(column: IListColumn) {
  return column.data?.isGroupable
    ? (item: Record<string, any>) => String(item?.[column.fieldName] ?? '')
    : undefined
}

/**
 * Component logic hook for `SectionListGrid`: the rows in the list view's order until the user
 * sorts, sorted by a column's own order where its text does not sort as it reads (numbers,
 * amounts, dates) with the rows without a value last both ways, grouped by a column whose
 * values repeat (`isGroupableType`), and the column menu on a header's click or right click, as
 * in the other lists.
 */
export function useSectionListGrid({ items, columns: sourceColumns }: ISectionListGridProps) {
  const columns = useMemo(
    () =>
      sourceColumns.map((column) => ({
        ...column,
        data: { ...column.data, isGroupable: isGroupableType(sectionColumnType(column)) }
      })),
    [sourceColumns]
  )
  const sort = useListGridSort(items, columns, undefined, sectionCompareFor)
  const sortedField = sort.columns.find((column) => column.isSorted)?.fieldName
  const sortedItems = useMemo(
    () => (sortedField ? blanksLast(sort.items, sortedField) : sort.items),
    [sort.items, sortedField]
  )
  const grouped = useListGridGroups(sortedItems, textFor)

  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()
  const openMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )

  return {
    items: grouped.items,
    groups: grouped.groups,
    groupedBy: grouped.groupedBy,
    columns: sort.columns,
    openMenu,
    menuProps: {
      menu,
      onDismiss: () => setMenu(undefined),
      onSort: sort.sortBy,
      onClearSort: sort.clearSort,
      groupBy: grouped.groupedBy,
      onGroupBy: grouped.onGroupBy
    }
  } as const
}
