import { SearchBoxProps } from '@fluentui/react-components'
import { isEmpty } from '@microsoft/sp-lodash-subset'
import {
  IListColumn,
  IListGridColumnMenuProps,
  IListGridColumnMenuTarget,
  IListGridSort,
  ResizeColumn,
  useListGridSort
} from 'pp365-shared-library'
import { useCallback, useContext, useMemo, useState } from 'react'
import { ProgramAdministrationContext } from '../context'
import { PROJECT_LIST_COLUMNS } from './columns'
import { createProjectRows, findProjects, hasSeveralHubs } from './projectRows'
import { IProjectListProps } from './types'

/** The order the lists open in, and go back to when the sort in force is chosen again. */
const INITIAL_SORT: IListGridSort = { fieldName: 'Title', descending: false }

/**
 * Derives grid rows, hub groups and columns while preserving controlled selection across searches,
 * and the column menu every list has: sort both ways, and a column's width. The groups are the
 * hubs', so the menu offers no other grouping.
 */
export function useProjectList(props: IProjectListProps) {
  const context = useContext(ProgramAdministrationContext)
  const [searchTerm, setSearchTerm] = useState('')
  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()

  const found = useMemo(() => findProjects(props.items, searchTerm), [props.items, searchTerm])
  const sort = useListGridSort(found, PROJECT_LIST_COLUMNS, INITIAL_SORT)

  const { rows, groups } = useMemo(
    () =>
      createProjectRows(sort.items, {
        isGrouped: hasSeveralHubs(props.items),
        isSearching: !!searchTerm,
        programHubs: props.programHubs,
        defaultGroupsExpanded: props.defaultGroupsExpanded
      }),
    [sort.items, props.items, searchTerm, props.programHubs, props.defaultGroupsExpanded]
  )

  const selectedIds = useMemo(() => new Set(props.selectedItems ?? []), [props.selectedItems])
  const selectedRows = useMemo(
    () => (props.selectedItems ? rows.filter(({ SiteId }) => selectedIds.has(SiteId)) : undefined),
    [rows, selectedIds, props.selectedItems]
  )

  const onSelectionChange = (selected: Record<string, any>[]) => {
    // The grid reports only visible rows; keep selections hidden by the current search.
    const shown = new Set(rows.map(({ SiteId }) => SiteId))
    const hidden = Array.from(selectedIds).filter((id) => !shown.has(id))
    props.onSelectionChange([...hidden, ...selected.map(({ SiteId }) => SiteId)])
  }

  const openMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )

  const menuProps: IListGridColumnMenuProps = {
    menu,
    onDismiss: () => setMenu(undefined),
    onSort: sort.sortBy,
    onClearSort: sort.clearSort
  }

  const onSearch: SearchBoxProps['onChange'] = (_, data) => {
    setSearchTerm(data?.value ?? '')
  }

  const selectionMode: 'multiselect' | 'none' = context.state.userHasManagePermission
    ? 'multiselect'
    : 'none'

  const showList =
    !isEmpty(context.state.childProjects) || context.state.loading || !!props.hideCommands

  return {
    rows,
    groups,
    columns: sort.columns,
    selectionMode,
    selectedRows,
    showList,
    onSelectionChange,
    openMenu,
    menuProps,
    onSearch,
    searchTerm
  }
}
