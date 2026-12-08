import { format, useExportToExcel } from 'pp365-shared-library'
import * as strings from 'ProjectWebPartsStrings'
import { useCallback, useContext } from 'react'
import { DynamicListContext } from '../context'
import { getFilteredItems } from '../useFilteredData'
import { getSelectedItems } from '../utils'

/**
 * The export button's text: how many selected rows it exports, when any are selected.
 */
export function getExportButtonText(selectedCount: number): string {
  if (selectedCount === 0) return strings.DynamicList.ExportToExcel
  return format(
    selectedCount === 1
      ? strings.DynamicList.ExportSelected
      : strings.DynamicList.ExportSelectedMultiple,
    selectedCount
  )
}

/**
 * Hook that provides functionality for exporting DynamicList data to Excel.
 *
 * Exports the selected rows, or else the rows the list shows (the search and the filters
 * applied), under the web part's title or else the list's, the file named after the view. The
 * export itself, its usage statistics and the toast when it fails are the shared library's
 * (`useExportToExcel`).
 */
export function useExcelExport(toasterId: string) {
  const context = useContext(DynamicListContext)
  const exportItems = useExportToExcel(toasterId)

  return useCallback(() => {
    context.setState({ isExporting: true })
    const { state } = context
    const getItems = () =>
      state.selectedItems?.length > 0 ? getSelectedItems(context) : getFilteredItems(state)
    exportItems(getItems, state.data?.listColumns || [], {
      name: context.props.title?.trim() || state.data?.listTitle || 'Export',
      fileNamePart: state.currentView?.title
    })
    context.setState({ isExporting: false })
  }, [context, exportItems])
}
