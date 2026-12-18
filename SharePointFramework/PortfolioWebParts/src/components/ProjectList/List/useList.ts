import * as strings from 'PortfolioWebPartsStrings'
import {
  IListGridColumnMenuProps,
  IListGridColumnMenuTarget,
  IListGroup,
  ProjectListModel,
  ResizeColumn,
  useListGridSort
} from 'pp365-shared-library'
import { useCallback, useContext, useMemo, useState } from 'react'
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
 * The projects grouped by the text a column shows, as the portfolio overview groups its rows: the
 * groups in Norwegian order with «Ikke satt» last, each named by the column and the text, and the
 * projects in each in the order they were sorted in.
 *
 * @param items The projects, sorted
 * @param column The column to group by
 * @param textOf The text a project shows in the column
 */
export function groupProjects(
  items: ProjectListModel[],
  column: IListColumn,
  textOf: (item: ProjectListModel) => string
): { items: ProjectListModel[]; groups: IListGroup[] } {
  const byText = new Map<string, ProjectListModel[]>()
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
      name: `${column.name}: ${text || strings.NotSet}`,
      startIndex,
      count
    }
    startIndex += count
    return group
  })
  return { items: texts.flatMap((text) => byText.get(text)), groups }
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

  const [groupBy, setGroupBy] = useState<IListColumn>()
  const grouped = useMemo(() => {
    const text = groupBy && textFor(groupBy)
    return text
      ? groupProjects(sort.items, groupBy, text)
      : { items: sort.items, groups: undefined }
  }, [sort.items, groupBy, textFor])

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
    groupBy: groupBy?.fieldName,
    // Grouping by the column grouped by already takes the grouping away, as in the overviews.
    onGroupBy: (column) =>
      setGroupBy((current) => (current?.fieldName === column.fieldName ? undefined : column))
  }

  return {
    items: grouped.items,
    groups: grouped.groups,
    groupedBy: groupBy?.fieldName,
    columns: sort.columns,
    onColumnHeaderClick: openMenu,
    menuProps
  }
}
