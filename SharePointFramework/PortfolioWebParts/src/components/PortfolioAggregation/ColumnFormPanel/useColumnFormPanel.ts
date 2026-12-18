import strings from 'PortfolioWebPartsStrings'
import {
  IColumnFormList,
  IColumnFormPanelProps,
  ProjectContentColumn,
  SPProjectContentColumnItem
} from 'pp365-shared-library'
import { usePortfolioAggregationContext } from '../context'
import { COLUMN_DELETED, COLUMN_FORM_PANEL_ON_SAVED, TOGGLE_COLUMN_FORM_PANEL } from '../reducer'
import { savedColumn } from './savedColumn'

/**
 * The aggregated overview's column panel, as the shared `ColumnFormPanel` takes it: the rows of
 * «Prosjektinnholdskolonner» in the web part's data source category, whose sort order is kept once
 * a column exists, whose change of how a column renders can apply to every view, and whose locked
 * columns cannot be deleted. A new column is added to the current view's data source; a minimum
 * width the user did not change is not sent.
 */
export function useColumnFormPanel(): IColumnFormPanelProps {
  const context = usePortfolioAggregationContext()
  const portalDataService = context.props.dataAdapter?.portalDataService
  const list: IColumnFormList = {
    save: async (values, { edited, isMinWidthUnchanged, persistRenderGlobally }) => {
      const columnItem: SPProjectContentColumnItem = {
        Id: values.id,
        GtSortOrder: values.sortOrder,
        Title: values.name,
        GtInternalName: values.internalName,
        GtManagedProperty: values.fieldName,
        GtFieldDataType: values.renderAs,
        GtDataSourceCategory: context.props.dataSourceCategory,
        GtColMinWidth: values.minWidth,
        GtColMaxWidth: values.maxWidth,
        GtIsGroupable: values.isGroupable
      }
      if (values.dataTypeProperties) {
        columnItem.GtFieldDataTypeProperties = JSON.stringify(values.dataTypeProperties, null, 2)
      }
      if (edited) {
        await portalDataService.updateProjectContentColumn(
          'PROJECT_CONTENT_COLUMNS',
          isMinWidthUnchanged ? { ...columnItem, GtColMinWidth: undefined } : columnItem,
          persistRenderGlobally
        )
      } else {
        columnItem.Id = await portalDataService.addColumnToDataSource(
          columnItem,
          context.state.currentView
        )
      }
      return savedColumn(columnItem, edited as ProjectContentColumn)
    },
    delete: (column) =>
      portalDataService.deleteItemFromList(
        'PROJECT_CONTENT_COLUMNS',
        (column as ProjectContentColumn).id
      ),
    displayNameDescription: strings.DisplayNameDescription,
    renderDescription: strings.ColumnRenderDescription,
    deleteConfirmation: {
      title: strings.ConfirmDeleteProjectContentColumnTitle,
      subText: strings.ConfirmDeleteProjectContentColumnSubText
    },
    sortOrder: { min: 40, max: 400, lockedWhenEditing: true },
    newColumnMaxWidth: 150,
    persistRenderGlobally: true,
    category: context.props.dataSourceCategory ?? '',
    // A locked column (the project column among them) is one the overview's lists depend on.
    deleteDisabledReason: (column) =>
      column?.data?.isLocked ? strings.LockedColumnDeleteDisabledReason : undefined
  }
  return {
    open: !!context.state.columnForm?.isOpen,
    column: context.state.columnForm?.column,
    list,
    // The category's columns too: the locked project and title columns, which a project-level
    // data source leaves out of its columns.
    columns: [
      ...(context.state.allColumnsForCategory ?? []),
      ...(context.state.columns ?? []),
      ...(context.props.configuration?.columns ?? [])
    ],
    deletedColumnIds: context.state.deletedColumnIds,
    onDismiss: () => context.dispatch(TOGGLE_COLUMN_FORM_PANEL({ isOpen: false })),
    onSaved: (column, isNew) =>
      context.dispatch(
        COLUMN_FORM_PANEL_ON_SAVED({ column: column as ProjectContentColumn, isNew })
      ),
    onDeleted: (columnId) => context.dispatch(COLUMN_DELETED({ columnId }))
  }
}
