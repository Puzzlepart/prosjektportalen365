import { useCallback, useMemo, useState } from 'react'
import { IListColumn } from '../../types'
import { sortItems } from '../../util/sortItems'

/**
 * A list's sort: the field of the column it is sorted by, and which way.
 */
export interface IListGridSort {
  /**
   * The `fieldName` of the column the rows are sorted by.
   */
  fieldName: string

  /**
   * Sorted with the largest (or last) value first.
   */
  descending: boolean
}

/**
 * The sort of a `ListGrid` that sorts its own rows, as the dynamic list does (the hub's lists sort
 * in their reducers): the rows sorted by a column as its type of data reads (`sortItems`: numbers
 * and dates by value, text ignoring case), the columns marked with the sort for the arrow in
 * their headers, and the ways to change it, a header's click (`toggleSort`: ascending first, then
 * the other way) and the column menu's choice (`sortBy`). The rows given are not sorted in place.
 *
 * @param items The rows, as the search and the filters leave them
 * @param columns The columns shown
 * @param initialSort The sort the list starts with; none keeps the rows' order
 */
export function useListGridSort<T extends Record<string, any>>(
  items: T[],
  columns: IListColumn[],
  initialSort?: IListGridSort
) {
  const [sort, setSort] = useState<IListGridSort | undefined>(initialSort)

  const sortedItems = useMemo(() => {
    const column = sort && columns.find((c) => c.fieldName === sort.fieldName)
    if (!column) return items
    return sortItems(
      [...items],
      { fieldName: column.fieldName, dataType: column['dataType'] },
      !sort.descending
    )
  }, [items, columns, sort])

  const sortedColumns = useMemo(
    () =>
      columns.map((column) => {
        const isSorted = !!sort && column.fieldName === sort.fieldName
        return { ...column, isSorted, isSortedDescending: isSorted && sort.descending }
      }),
    [columns, sort]
  )

  const sortBy = useCallback(
    (column: IListColumn, descending: boolean) =>
      setSort({ fieldName: column.fieldName, descending }),
    []
  )

  const toggleSort = useCallback(
    (column: IListColumn) =>
      setSort((previous) => ({
        fieldName: column.fieldName,
        descending: previous?.fieldName === column.fieldName ? !previous.descending : false
      })),
    []
  )

  return { items: sortedItems, columns: sortedColumns, sort, sortBy, toggleSort } as const
}
