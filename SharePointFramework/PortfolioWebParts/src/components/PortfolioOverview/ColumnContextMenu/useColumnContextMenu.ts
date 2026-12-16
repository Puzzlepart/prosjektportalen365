import {
  IListGridColumnMenuProps,
  ProjectColumn,
  ProjectColumnCustomSort
} from 'pp365-shared-library'
import { useContext } from 'react'
import { useAddColumn } from '../../List'
import { PortfolioOverviewContext } from '../context'
import {
  SET_GROUP_BY,
  SET_SORT,
  TOGGLE_COLUMN_CONTEXT_MENU,
  TOGGLE_COLUMN_FORM_PANEL,
  TOGGLE_EDIT_VIEW_COLUMNS_PANEL
} from '../reducer'

/**
 * The portfolio overview's column menu, as the lists' shared menu takes it: sort both ways and by
 * the column's own orders, group by it, its width, and the column settings with «Vis eller skjul
 * kolonner», which only the add column's menu had until 1.16. Site administrators may change the
 * columns of any view, and a view's author those of the view. This only decides what the menu
 * offers: `PROJECT_COLUMNS` lives in the hub's portal site, where SharePoint enforces the write
 * permission. A program view gets no columns added, shown or hidden here.
 */
export function useColumnContextMenu(): IListGridColumnMenuProps {
  const context = useContext(PortfolioOverviewContext)
  const { isAddColumn } = useAddColumn()
  const user = context?.props.pageContext?.user
  const userEmail = user?.email ?? user?.loginName
  const isViewAuthor = !!userEmail && context?.state.currentView?.author === userEmail
  return {
    menu: context?.state.columnContextMenu ?? undefined,
    onDismiss: () => context?.dispatch(TOGGLE_COLUMN_CONTEXT_MENU(null)),
    onSort: (column, descending) =>
      context.dispatch(
        SET_SORT({ column: column as ProjectColumn, isSortedDescending: descending })
      ),
    customSort: context?.state.sortBy?.customSort?.name,
    onCustomSort: (column, customSort) =>
      context.dispatch(
        SET_SORT({
          column: column as ProjectColumn,
          customSort: customSort as ProjectColumnCustomSort
        })
      ),
    groupBy: context?.state.groupBy?.fieldName,
    onGroupBy: (column) => context.dispatch(SET_GROUP_BY(column as ProjectColumn)),
    columnSettings: {
      canManage: !!(context?.props.isSiteAdmin || isViewAuthor),
      locked: !!context?.state.currentView?.isProgramView,
      onEdit: (column) =>
        context.dispatch(
          TOGGLE_COLUMN_FORM_PANEL({ isOpen: true, column: column as ProjectColumn })
        ),
      onShowHide: () => context.dispatch(TOGGLE_EDIT_VIEW_COLUMNS_PANEL({ isOpen: true })),
      onAdd: () => context.dispatch(TOGGLE_COLUMN_FORM_PANEL({ isOpen: true })),
      isAddColumn
    }
  }
}
