import strings from 'PortfolioWebPartsStrings'
import { IListColumn, IListGridColumnSettings, ProjectContentColumn } from 'pp365-shared-library'
import { IPortfolioAggregationContext } from '../context'
import { TOGGLE_COLUMN_FORM_PANEL, TOGGLE_EDIT_VIEW_COLUMNS_PANEL } from '../reducer'

/**
 * The aggregated overview's column settings, one rule for the column menu's «Kolonneinnstillinger»
 * and the toolbar's «Handlinger». Site administrators may change the columns; this only decides
 * what the overview offers, as `PROJECT_CONTENT_COLUMNS` lives in the hub's portal site, where
 * SharePoint enforces the write permission. The settings of a column the view does not have, and
 * every column's when the web part locks them, cannot be opened.
 *
 * @param context The overview's context
 */
export function getColumnSettings(context: IPortfolioAggregationContext): IListGridColumnSettings {
  const isInView = (column: IListColumn) =>
    context.state.columns.some((viewColumn) => viewColumn.fieldName === column.fieldName)
  return {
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
    onAdd: () => context.dispatch(TOGGLE_COLUMN_FORM_PANEL({ isOpen: true }))
  }
}
