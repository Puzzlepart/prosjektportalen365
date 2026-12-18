import { MenuProps, useId } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import { IListColumn, IMenuItem } from '../../../types'
import { format } from '../../../util/format'
import { IListGridColumnMenuProps } from './types'

const TEXT_TYPES = [
  'text',
  'note',
  'user',
  'usermulti',
  'tags',
  'url',
  'choice',
  'multichoice',
  'lookup',
  'lookupmulti',
  'filename',
  'taxonomyfieldtype',
  'taxonomyfieldtypemulti'
]
const NUMBER_TYPES = ['number', 'currency', 'percentage', 'integer', 'counter']
const DATE_TYPES = ['date', 'datetime']

/**
 * The menu's names for sorting by the column, ascending and descending, by the column's type as
 * SharePoint's own column menus name them: «A til Å» for text, «Minste til største» for numbers,
 * «Eldste til nyeste» for dates, and «Sorter stigende» for the rest. The type is the hub's
 * `dataType`, else the list field's (`data.type`, `data.renderAs`).
 *
 * @param column The column
 */
export function getSortLabels(column: IListColumn): [ascending: string, descending: string] {
  const type = String(
    (column as { dataType?: string })?.dataType ??
      column?.data?.type ??
      column?.data?.renderAs ??
      ''
  ).toLowerCase()
  if (TEXT_TYPES.includes(type)) return [strings.ListSortAToZLabel, strings.ListSortZToALabel]
  if (NUMBER_TYPES.includes(type)) {
    return [strings.ListSortSmallestFirstLabel, strings.ListSortLargestFirstLabel]
  }
  if (DATE_TYPES.includes(type)) {
    return [strings.ListSortOldestFirstLabel, strings.ListSortNewestFirstLabel]
  }
  return [strings.ListSortAscendingLabel, strings.ListSortDescendingLabel]
}

/**
 * The commands under «Kolonneinnstillinger». Showing or hiding the view's columns and adding one
 * follow the same rule here as in the toolbar's «Handlinger» (`createColumnActionsMenuItem`).
 */
function getColumnSettingsItems(
  column: IListColumn,
  settings: IListGridColumnMenuProps['columnSettings']
): IMenuItem[] {
  const isViewLocked = !settings.canManage || !!settings.locked
  const showHide: IMenuItem = {
    key: 'SHOW_HIDE_COLUMNS',
    text: strings.ListShowHideColumnsLabel,
    iconProps: { iconName: 'Eye' },
    disabled: isViewLocked,
    onClick: () => settings.onShowHide()
  }
  const add: IMenuItem = {
    key: 'ADD_COLUMN',
    text: strings.ListAddColumnLabel,
    iconProps: { iconName: 'Add' },
    disabled: isViewLocked,
    onClick: () => settings.onAdd()
  }
  const disabledReason = settings.disabledReason?.(column)
  return [
    {
      key: 'COLUMN_SETTINGS',
      text: strings.ListColumnSettingsLabel,
      iconProps: { iconName: 'TableSettings' },
      disabled: !!disabledReason,
      title: disabledReason,
      subMenuProps: {
        items: [
          {
            key: 'EDIT_COLUMN',
            text: strings.ListEditColumnLabel,
            iconProps: { iconName: 'TableCellEdit' },
            disabled: !settings.canManage,
            onClick: () => settings.onEdit(column)
          },
          { key: 'DIVIDER_03', itemType: 'divider' },
          // In «Handlinger»'s order, so the two read the same wherever they are.
          add,
          showHide
        ]
      }
    }
  ]
}

/**
 * The column menu's commands for the open column, in the order every list shows them: the two
 * sort directions and the column's own orders, grouping, the column's width, and its settings.
 * A list chooses its commands by what it passes (`IListGridColumnMenuProps`).
 *
 * @param props The menu's props, with the open menu
 */
export function getColumnMenuItems(props: IListGridColumnMenuProps): IMenuItem[] {
  if (!props.menu) return []
  const { column, resizeColumn } = props.menu
  const [ascending, descending] = getSortLabels(column)
  const isDirectionSorted = column.isSorted && !props.customSort
  // The sort in force, chosen again, takes the sort away (`onClearSort`), as grouping by the
  // column grouped by takes the grouping away.
  const sortOrClear = (checked: boolean, sort: () => void) => () =>
    checked && props.onClearSort ? props.onClearSort(column) : sort()
  const customSorts: IMenuItem[] = props.onCustomSort
    ? ((column.data?.customSorts ?? []) as { name: string }[]).map((customSort, index) => ({
        key: `CUSTOM_SORT_${index}`,
        text: customSort.name,
        data: { name: `${column.key}_customSort`, value: customSort.name },
        canCheck: true,
        checked: column.isSorted && props.customSort === customSort.name,
        onClick: sortOrClear(column.isSorted && props.customSort === customSort.name, () =>
          props.onCustomSort(column, customSort)
        )
      }))
    : []
  const columnItems: IMenuItem[] = [
    resizeColumn && {
      key: 'RESIZE_COLUMN',
      text: strings.ListResizeColumnLabel,
      iconProps: { iconName: 'TableResizeColumn' },
      // With the item's own event: Fluent's keyboard mode starts from it (WCAG 2.1.1).
      onClick: (event) => resizeColumn(event)
    },
    ...(props.columnSettings ? getColumnSettingsItems(column, props.columnSettings) : [])
  ].filter(Boolean)
  return [
    {
      key: 'SORT_ASC',
      text: ascending,
      iconProps: { iconName: 'TextSortAscending' },
      data: { name: `${column.key}_sort`, value: 'asc' },
      canCheck: true,
      checked: isDirectionSorted && !column.isSortedDescending,
      onClick: sortOrClear(isDirectionSorted && !column.isSortedDescending, () =>
        props.onSort(column, false)
      )
    },
    {
      key: 'SORT_DESC',
      text: descending,
      iconProps: { iconName: 'TextSortDescending' },
      data: { name: `${column.key}_sort`, value: 'desc' },
      canCheck: true,
      checked: isDirectionSorted && !!column.isSortedDescending,
      onClick: sortOrClear(isDirectionSorted && !!column.isSortedDescending, () =>
        props.onSort(column, true)
      )
    },
    customSorts.length > 0 && {
      key: 'CUSTOM_SORTS_HEADER',
      text: strings.ListCustomSortsLabel,
      iconProps: { iconName: 'ArrowSort' },
      subMenuProps: { items: customSorts }
    },
    props.onGroupBy && { key: 'DIVIDER_01', itemType: 'divider' },
    props.onGroupBy && {
      key: 'GROUP_BY',
      text: format(strings.ListGroupByColumnLabel, column.name),
      iconProps: { iconName: 'GroupList' },
      // A checkable item needs a name and a value: without them the menu keeps its check under an
      // undefined key and never shows it.
      data: { name: 'groupBy', value: column.fieldName },
      canCheck: true,
      checked: !!props.groupBy && props.groupBy === column.fieldName,
      disabled: !column.data?.isGroupable,
      onClick: () => props.onGroupBy(column)
    },
    columnItems.length > 0 && { key: 'DIVIDER_02', itemType: 'divider' },
    ...columnItems
  ].filter(Boolean) as IMenuItem[]
}

/**
 * The checked items' values by their name, the menu's own and its submenus', for the menu to show
 * what the list is sorted and grouped by. Until 1.16 the overviews' menus worked them out and
 * never handed them to the menu, which showed only the last choice made in it: not a sort from
 * the view or the header.
 *
 * @param items The menu's items
 */
export function getCheckedValues(items: IMenuItem[]): MenuProps['checkedValues'] {
  const checkedValues: MenuProps['checkedValues'] = {}
  const visit = (item: IMenuItem) => {
    if (item.canCheck && item.checked && item.data?.name) {
      checkedValues[item.data.name] = [String(item.data.value)]
    }
    item.subMenuProps?.items.forEach(visit)
  }
  items.forEach(visit)
  return checkedValues
}

/**
 * How a menu list lines its items up: a column for the checks where any item can be checked, and
 * one for the icons where any item has one, kept free in every item. Without them Fluent gives
 * only a checkable item the check's room, so a sort's icon stood to the right of «Endre
 * kolonnebredde»'s.
 *
 * @param items The list's items
 */
export function getMenuListLayout(items: IMenuItem[]): {
  hasCheckmarks: boolean
  hasIcons: boolean
} {
  return {
    hasCheckmarks: items.some((item) => item.canCheck),
    hasIcons: items.some((item) => !!item.iconProps?.iconName)
  }
}

/**
 * Component logic hook for `ListGridColumnMenu`: the open column's commands, what is checked, how
 * the menu lines them up, and the closing of the menu.
 *
 * @param props The menu's props
 */
export function useListGridColumnMenu(props: IListGridColumnMenuProps) {
  const fluentProviderId = useId('fp-list-grid-column-menu')
  const items = getColumnMenuItems(props)
  const checkedValues = getCheckedValues(items)
  const layout = getMenuListLayout(items)
  const onOpenChange: MenuProps['onOpenChange'] = (_event, data) => {
    if (!data.open) props.onDismiss()
  }
  return { items, checkedValues, layout, onOpenChange, fluentProviderId } as const
}
