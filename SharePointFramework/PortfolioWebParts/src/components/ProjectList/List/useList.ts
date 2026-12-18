import * as strings from 'PortfolioWebPartsStrings'
import {
  IListGridColumnMenuProps,
  IListGridColumnMenuTarget,
  ProjectListModel,
  ResizeColumn,
  useListGridGroups,
  useListGridSort
} from 'pp365-shared-library'
import { useCallback, useContext, useState } from 'react'
import { ListContext } from './context'
import { getFieldTags } from './getFieldTags'
import { IListColumn } from './types'
import { useColumns } from './useColumns'

/** The text of a field's tags, as the list shows them, for the tag columns' order and groups. */
function tagText(item: ProjectListModel, field: string) {
  return getFieldTags(item, field).join(', ')
}

/**
 * A site that awaits the project setup ahead of the projects, then the column's own order: first
 * in the ascending order the list opens with, by any column (#1807).
 *
 * @param compare The column's own order
 */
function awaitingSetupFirst(compare: (a: ProjectListModel, b: ProjectListModel) => number) {
  return (a: ProjectListModel, b: ProjectListModel) => {
    if (!!a.isAwaitingSetup !== !!b.isAwaitingSetup) return a.isAwaitingSetup ? -1 : 1
    return compare(a, b)
  }
}

/**
 * The projects of the list view as the portfolio overview has its rows: a column's header opens
 * the column menu (`ListGridColumnMenu`), which sorts by the column both ways, named by its type,
 * groups by it where it can be grouped by, and changes its width from the keyboard. By title until
 * the user sorts. Title and phase sort and group by their text, a person by name and a tag column
 * by its tags' text; the logo and menu columns have no name, and no menu. A site that awaits the
 * setup sorts ahead of the projects, and groups by its phase as «Venter på oppsett».
 */
export function useList() {
  const context = useContext(ListContext)
  const columns = useColumns()

  const textFor = useCallback(
    (column: IListColumn): ((item: ProjectListModel) => string) | undefined => {
      switch (column.key) {
        case 'title':
          return (item) => item.title ?? ''
        case 'phase':
          return (item) => (item.isAwaitingSetup ? strings.AwaitingSetupLabel : (item.phase ?? ''))
        case 'primaryUserRole':
          return (item) => item.primaryUser?.name ?? ''
        case 'secondaryUserRole':
          return (item) => item.secondaryUser?.name ?? ''
        case 'primaryField':
          return (item) => tagText(item, context.primaryField)
        case 'secondaryField':
          return (item) => tagText(item, context.secondaryField)
      }
      return undefined
    },
    [context.primaryField, context.secondaryField]
  )

  const compareFor = useCallback(
    (column: IListColumn) => {
      const text = textFor(column)
      if (!text) return undefined
      // The phase sorts by the project's own phase, as before: an awaiting site comes first anyway.
      const sortText = column.key === 'phase' ? (item: ProjectListModel) => item.phase ?? '' : text
      return awaitingSetupFirst((a, b) => sortText(a).localeCompare(sortText(b), 'nb'))
    },
    [textFor]
  )

  const sort = useListGridSort(
    context.projects ?? [],
    columns,
    { fieldName: 'title', descending: false },
    compareFor
  )

  // Grouped as the overviews group, «Ikke satt» last (`useListGridGroups`).
  const grouped = useListGridGroups(sort.items, textFor)

  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()
  const openMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )

  const menuProps: IListGridColumnMenuProps = {
    menu,
    onDismiss: () => setMenu(undefined),
    onSort: sort.sortBy,
    // The sort in force chosen again: back to the title's order the list opens with.
    onClearSort: sort.clearSort,
    groupBy: grouped.groupedBy,
    // Grouping by the column grouped by already takes the grouping away, as in the overviews.
    onGroupBy: grouped.onGroupBy
  }

  return {
    items: grouped.items,
    groups: grouped.groups,
    groupedBy: grouped.groupedBy,
    columns: sort.columns,
    onColumnHeaderClick: openMenu,
    menuProps
  }
}
