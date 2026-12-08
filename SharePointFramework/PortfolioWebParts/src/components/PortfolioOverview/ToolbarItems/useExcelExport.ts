import { useExportToExcel } from 'pp365-shared-library'
import { useCallback } from 'react'
import { IPortfolioOverviewContext } from '../context'
import { filterItems } from '../hooks/useFilteredData'
import { EXCEL_EXPORT_ERROR, EXCEL_EXPORT_SUCCESS, START_EXCEL_EXPORT } from '../reducer'

/**
 * Hook that provides functionality for exporting data to Excel.
 *
 * Exports the selected rows, or else the rows the list shows (the search and the filters
 * applied), under the web part's title and, when the web part asks, the view's. The export
 * itself, its usage statistics and the toast when it fails are the shared library's
 * (`useExportToExcel`), counted for the web part the overview is in.
 */
export function useExcelExport(context: IPortfolioOverviewContext) {
  const exportItems = useExportToExcel(context.toasterId)

  return useCallback(() => {
    context.dispatch(START_EXCEL_EXPORT())
    const { selectedItems, columns, currentView } = context.state
    const getItems = () => (selectedItems?.length > 0 ? selectedItems : filterItems(context))
    const made = exportItems(getItems, columns, {
      name: context.props.title,
      fileNamePart: context.props.includeViewNameInExcelExportFilename
        ? currentView?.title
        : undefined
    })
    context.dispatch(made ? EXCEL_EXPORT_SUCCESS() : EXCEL_EXPORT_ERROR())
  }, [context.state, context.props, exportItems])
}
