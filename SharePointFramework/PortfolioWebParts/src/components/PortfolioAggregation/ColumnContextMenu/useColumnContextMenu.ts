import strings from 'PortfolioWebPartsStrings'
import { IListGridColumnMenuProps, IListColumn, ProjectContentColumn } from 'pp365-shared-library'
import { useAddColumn } from '../../List'
import { usePortfolioAggregationContext } from '../context'
import {
  SET_GROUP_BY,
  SET_SORT,
  TOGGLE_COLUMN_CONTEXT_MENU,
  TOGGLE_COLUMN_FORM_PANEL,
  TOGGLE_EDIT_VIEW_COLUMNS_PANEL
} from '../reducer'

/**
 * The aggregated overview's column menu, as the lists' shared menu takes it: sort both ways, group
 * by the column, its width, and the column settings. Site administrators may change the columns;
 * this only decides what the menu offers, as `PROJECT_CONTENT_COLUMNS` lives in the hub's portal
 * site, where SharePoint enforces the write permission. The settings of a column the view does
 * not have, and every column's when the web part locks them, cannot be opened.
 */
export function useColumnContextMenu(): IListGridColumnMenuProps {
  const context = usePortfolioAggregationContext()
  const { isAddColumn } = useAddColumn()
  const isInView = (column: IListColumn) =>
    context.state.columns.some((viewColumn) => viewColumn.fieldName === column.fieldName)
  return {
    menu: context.state.columnContextMenu ?? undefined,
    onDismiss: () => context.dispatch(TOGGLE_COLUMN_CONTEXT_MENU(null)),
    onSort: (column, descending) =>
      context.dispatch(
        SET_SORT({ column: column as ProjectContentColumn, isSortedDescending: descending })
      ),
    groupBy: context.state.groupBy?.fieldName,
    onGroupBy: (column) =>
      context.dispatch(SET_GROUP_BY({ column: column as ProjectContentColumn })),
    columnSettings: {
      canManage: !!context.props.pageContext?.legacyPageContext?.isSiteAdmin,
      locked: !!context.props.lockedColumns,
      disabledReason: (column) =>
        isInView(column) && !context.props.lockedColumns
          ? undefined
          : strings.ColumnSettingsDisabledTooltip,
      onEdit: (column) =>
        context.dispatch(
          TOGGLE_COLUMN_FORM_PANEL({ isOpen: true, column: column as ProjectContentColumn })
        ),
      onShowHide: () => context.dispatch(TOGGLE_EDIT_VIEW_COLUMNS_PANEL({ isOpen: true })),
      onAdd: () => context.dispatch(TOGGLE_COLUMN_FORM_PANEL({ isOpen: true })),
      isAddColumn
    }
  }
}
