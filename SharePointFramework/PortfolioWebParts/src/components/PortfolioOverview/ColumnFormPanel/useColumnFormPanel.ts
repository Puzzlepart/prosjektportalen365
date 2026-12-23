import strings from 'PortfolioWebPartsStrings'
import _ from 'lodash'
import {
  IColumnFormList,
  IColumnFormPanelProps,
  ProjectColumn,
  SPProjectColumnItem
} from 'pp365-shared-library'
import { useContext } from 'react'
import { PortfolioOverviewContext } from '../context'
import { COLUMN_DELETED, COLUMN_FORM_PANEL_ON_SAVED, TOGGLE_COLUMN_FORM_PANEL } from '../reducer'
import { savedColumn } from './savedColumn'
import { visibilityOptions } from './types'

/**
 * The portfolio overview's column panel, as the shared `ColumnFormPanel` takes it: the rows of
 * «Prosjektkolonner», which choose the pages they show on and whether they can be filtered on,
 * and suggest their search property from their internal name. A new column is added to the
 * current view; an edited one keeps its internal name and search property, and the widths the
 * user did not change.
 */
export function useColumnFormPanel(): IColumnFormPanelProps {
  const context = useContext(PortfolioOverviewContext)
  const portalDataService = context?.props.dataAdapter?.portalDataService
  const list: IColumnFormList = {
    save: async (values, { edited, isMinWidthUnchanged, isMaxWidthUnchanged }) => {
      const columnItem: SPProjectColumnItem = {
        Id: values.id,
        GtSortOrder: values.sortOrder,
        Title: values.name,
        GtInternalName: values.internalName,
        GtManagedProperty: values.fieldName,
        GtFieldDataType: values.renderAs,
        GtColMinWidth: values.minWidth,
        GtColMaxWidth: values.maxWidth,
        GtShowFieldFrontpage: values.visibility.includes('Frontpage'),
        GtShowFieldPortfolio: values.visibility.includes('Portfolio'),
        GtShowFieldProjectStatus: values.visibility.includes('ProjectStatus'),
        GtIsGroupable: values.isGroupable,
        GtIsRefinable: values.isRefinable
      }
      if (values.dataTypeProperties) {
        columnItem.GtFieldDataTypeProperties = JSON.stringify(values.dataTypeProperties, null, 2)
      }
      if (edited) {
        await portalDataService.updateItemInList(
          'PROJECT_COLUMNS',
          (edited as ProjectColumn).id,
          _.omit(columnItem, [
            'Id',
            'GtInternalName',
            'GtManagedProperty',
            ...(isMinWidthUnchanged ? ['GtColMinWidth'] : []),
            ...(isMaxWidthUnchanged ? ['GtColMaxWidth'] : [])
          ])
        )
      } else {
        // The id comes back from the list, so the column in the state can be edited and deleted
        // without a reload.
        columnItem.Id = await portalDataService.addColumnToPortfolioView(
          columnItem,
          context.state.currentView
        )
      }
      return savedColumn(columnItem, edited as ProjectColumn)
    },
    delete: (column) =>
      portalDataService.deleteItemFromList('PROJECT_COLUMNS', (column as ProjectColumn).id),
    displayNameDescription: strings.DisplayNamePortfolioOverviewDescription,
    renderDescription: strings.PortfolioOverviewColumnRenderDescription,
    deleteConfirmation: {
      title: strings.ConfirmDeleteProjectColumnTitle,
      subText: strings.ConfirmDeleteProjectColumnSubText
    },
    sortOrder: { min: 10, max: 990 },
    visibilityOptions,
    refinable: true,
    managedProperties: context?.state.managedProperties ?? []
  }
  return {
    open: !!context?.state.columnForm?.isOpen,
    column: context?.state.columnForm?.column,
    list,
    columns: [...(context?.state.columns ?? []), ...(context?.props.configuration?.columns ?? [])],
    deletedColumnIds: context?.state.deletedColumnIds,
    onDismiss: () => context.dispatch(TOGGLE_COLUMN_FORM_PANEL({ isOpen: false })),
    onSaved: (column, isNew) =>
      context.dispatch(COLUMN_FORM_PANEL_ON_SAVED({ column: column as ProjectColumn, isNew })),
    onDeleted: (columnId) => context.dispatch(COLUMN_DELETED({ columnId }))
  }
}
