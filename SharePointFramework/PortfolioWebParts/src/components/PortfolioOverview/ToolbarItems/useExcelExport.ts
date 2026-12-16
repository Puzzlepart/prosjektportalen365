import { useListExcelExport } from 'pp365-shared-library'
import { IPortfolioOverviewContext } from '../context'
import { filterItems } from '../hooks/useFilteredData'
import { EXCEL_EXPORT_ERROR, EXCEL_EXPORT_SUCCESS, START_EXCEL_EXPORT } from '../reducer'

/**
 * The portfolio overview's export to Excel, on the lists' one export (`useListExcelExport`, D58):
 * the selected rows, or else the rows the list shows (the search and the filters applied), under
 * the web part's title and, when the web part asks, the view's; the export's state in the
 * overview's reducer.
 */
export function useExcelExport(context: IPortfolioOverviewContext) {
  return useListExcelExport({
    toasterId: context.toasterId,
    selectedItems: () => context.state.selectedItems,
    shownItems: () => filterItems(context),
    columns: context.state.columns,
    name: context.props.title,
    fileNamePart: context.props.includeViewNameInExcelExportFilename
      ? context.state.currentView?.title
      : undefined,
    onStart: () => context.dispatch(START_EXCEL_EXPORT()),
    onEnd: (made) => context.dispatch(made ? EXCEL_EXPORT_SUCCESS() : EXCEL_EXPORT_ERROR())
  })
}
