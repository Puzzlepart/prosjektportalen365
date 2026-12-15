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
 * The projects of the list view in the order the user sorts them by a column's header: by title
 * until then, as the list started before. Title and phase sort by their text, a person by name and
 * a tag column by its tags' text; the logo and menu columns have no name and do not sort.
 */
export function useList() {
  const context = useContext(ListContext)
  const columns = useColumns()

  const compareFor = useCallback(
    (column: IListColumn) => {
      const byText = (text: (item: ProjectListModel) => string) => (a, b) =>
        text(a).localeCompare(text(b), 'nb')
      switch (column.key) {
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
