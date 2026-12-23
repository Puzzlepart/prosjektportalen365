import { format, useListExcelExport } from 'pp365-shared-library'
import * as strings from 'ProjectWebPartsStrings'
import { useContext } from 'react'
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
 * The dynamic list's export to Excel, on the lists' one export (`useListExcelExport`, D58): the
 * selected rows, or else the rows the list shows (the search and the filters applied), under the
 * web part's title or else the list's, the file named after the view; the list's `isExporting`
 * while it runs.
 */
export function useExcelExport(toasterId: string) {
  const context = useContext(DynamicListContext)
  return useListExcelExport({
    toasterId,
    selectedItems: () =>
      context.state.selectedItems?.length > 0 ? getSelectedItems(context) : undefined,
    shownItems: () => getFilteredItems(context.state),
    columns: context.state.data?.listColumns || [],
    name: context.props.title?.trim() || context.state.data?.listTitle || 'Export',
    fileNamePart: context.state.currentView?.title,
    onStart: () => context.setState({ isExporting: true }),
    onEnd: () => context.setState({ isExporting: false })
  })
}
