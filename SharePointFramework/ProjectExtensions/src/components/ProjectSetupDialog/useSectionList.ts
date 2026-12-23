import {
  IListColumn,
  IListGridColumnMenuProps,
  IListGridColumnMenuTarget,
  ResizeColumn,
  useListGridGroups,
  useListGridSort
} from 'pp365-shared-library'
import { useCallback, useState } from 'react'

/**
 * A setup section's list as every list is (D79): the column menu on a header's click or right
 * click, which sorts both ways, takes the sort away when it is chosen again (back to the section's
 * own order: what the template requires, then what is selected, then by name), groups by a column
 * that can be grouped by, and changes a column's width. It sorts by the text the cells show
 * (`textOf`): a column such as «Innholdstype» or «Angitt i mal» has no field of its own on the row.
 *
 * @param items The rows, in the section's own order
 * @param columns The columns, a column to group by with `data.isGroupable`
 * @param textOf The text a row shows in a column, which the groups read
 */
export function useSectionList<T extends Record<string, any>>(
  items: T[],
  columns: IListColumn[],
  textOf: (item: T, column: IListColumn) => string
) {
  // By the text the cells show, in Norwegian order, the rows without one last.
  const compareFor = useCallback(
    (column: IListColumn) => (a: T, b: T) => {
      const [x, y] = [textOf(a, column), textOf(b, column)]
      if (!x || !y) return x ? -1 : y ? 1 : 0
      return x.localeCompare(y, 'nb', { sensitivity: 'base' })
    },
    [textOf]
  )
  const sort = useListGridSort(items, columns, undefined, compareFor)
  const textFor = useCallback(
    (column: IListColumn) =>
      column.data?.isGroupable ? (item: T) => textOf(item, column) : undefined,
    [textOf]
  )
  const grouped = useListGridGroups(sort.items, textFor)

  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()
  const openMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )
  // No «Grupper etter» where no column can be grouped by (the extensions' list).
  const canGroup = columns.some((column) => column.data?.isGroupable)
  const menuProps: IListGridColumnMenuProps = {
    menu,
    onDismiss: () => setMenu(undefined),
    onSort: sort.sortBy,
    onClearSort: sort.clearSort,
    groupBy: grouped.groupedBy,
    onGroupBy: canGroup ? grouped.onGroupBy : undefined
  }

  return {
    items: grouped.items as T[],
    groups: grouped.groups,
    groupedBy: grouped.groupedBy,
    columns: sort.columns,
    openMenu,
    menuProps
  } as const
}
