import { IListGridColumnSettings, ProjectColumn } from 'pp365-shared-library'
import { IPortfolioOverviewContext } from '../context'
import { TOGGLE_COLUMN_FORM_PANEL, TOGGLE_EDIT_VIEW_COLUMNS_PANEL } from '../reducer'

/**
 * The portfolio overview's column settings, one rule for the column menu's «Kolonneinnstillinger»
 * and the toolbar's «Handlinger». Site administrators may change the columns of any view, and a
 * view's author those of the view; a program view gets no columns added, shown or hidden here.
 * This only decides what the overview offers: `PROJECT_COLUMNS` lives in the hub's portal site,
 * where SharePoint enforces the write permission.
 *
 * @param context The overview's context
 */
export function getColumnSettings(context: IPortfolioOverviewContext): IListGridColumnSettings {
  const user = context?.props.pageContext?.user
  const userEmail = user?.email ?? user?.loginName
  const isViewAuthor = !!userEmail && context?.state.currentView?.author === userEmail
  return {
    canManage: !!(context?.props.isSiteAdmin || isViewAuthor),
    locked: !!context?.state.currentView?.isProgramView,
    onEdit: (column) =>
      context.dispatch(TOGGLE_COLUMN_FORM_PANEL({ isOpen: true, column: column as ProjectColumn })),
    onShowHide: () => context.dispatch(TOGGLE_EDIT_VIEW_COLUMNS_PANEL({ isOpen: true })),
    onAdd: () => context.dispatch(TOGGLE_COLUMN_FORM_PANEL({ isOpen: true }))
  }
}
