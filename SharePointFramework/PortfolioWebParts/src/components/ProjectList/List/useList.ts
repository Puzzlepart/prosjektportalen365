import { ProjectListModel, useListGridSort } from 'pp365-shared-library'
import { useCallback, useContext } from 'react'
import { ListContext } from './context'
import { IListColumn } from './types'
import { useColumns } from './useColumns'

/** The text of a field's tags, as the list shows them, for the tag columns' order. */
function tagText(item: ProjectListModel, field: string) {
  const value = item?.data?.[field] || item?.data?.[`${field}Text`] || ''
  return String(value)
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
 * The projects of the list view in the order the user sorts them by a column's header: by title
 * until then, as the list started before. Title and phase sort by their text, a person by name and
 * a tag column by its tags' text; the logo and menu columns have no name and do not sort. A site
 * that awaits the setup sorts ahead of the projects.
 */
export function useList() {
  const context = useContext(ListContext)
  const columns = useColumns()

  const compareFor = useCallback(
    (column: IListColumn) => {
      const byText = (text: (item: ProjectListModel) => string) =>
        awaitingSetupFirst((a, b) => text(a).localeCompare(text(b), 'nb'))
      switch (column.key) {
        case 'title':
          return byText((item) => item.title ?? '')
        case 'phase':
          return byText((item) => item.phase ?? '')
        case 'primaryUserRole':
          return byText((item) => item.primaryUser?.name ?? '')
        case 'secondaryUserRole':
          return byText((item) => item.secondaryUser?.name ?? '')
        case 'primaryField':
          return byText((item) => tagText(item, context.primaryField))
        case 'secondaryField':
          return byText((item) => tagText(item, context.secondaryField))
      }
      return undefined
    },
    [context.primaryField, context.secondaryField]
  )

  const sort = useListGridSort(
    context.projects ?? [],
    columns,
    { fieldName: 'title', descending: false },
    compareFor
  )

  return {
    items: sort.items,
    columns: sort.columns,
    onColumnHeaderClick: (column: IListColumn) => sort.toggleSort(column)
  }
}
