import { IListColumn } from '../../types'
import { IExportToExcelOptions, useExportToExcel } from './useExportToExcel'

/**
 * What a list hands the export: its rows and columns, what the workbook is named, and what the
 * list adds (a value's export form, the measurements sheet, its own state while the export runs).
 */
export interface IListExcelExportOptions extends IExportToExcelOptions {
  /**
   * The web part's toaster, where a failed export is told.
   */
  toasterId: string

  /**
   * The rows selected, which the export takes over the rows shown when there are any.
   */
  selectedItems: () => Record<string, any>[] | undefined

  /**
   * The rows the list shows: searched and filtered as it shows them.
   */
  shownItems: () => Record<string, any>[]

  /**
   * The columns exported.
   */
  columns: IListColumn[]

  /**
   * The rows as exported, where the list exports a value otherwise than its cell shows it (the
   * aggregated overview's trend, as its achievement).
   */
  toExported?: (items: Record<string, any>[]) => Record<string, any>[]

  /**
   * Called as the export starts (the list's own state while it runs).
   */
  onStart?: () => void

  /**
   * Called as the export ends, with whether the file was made.
   */
  onEnd?: (made: boolean) => void
}

/**
 * The one Excel export of the lists (D58): the portfolio overview, the aggregated overview and the
 * dynamic list each hand it what they need. It exports the selected rows, or else the rows the
 * list shows, in their export form, under the list's name; the export, its usage statistics and
 * the toast when it fails are `useExportToExcel`'s.
 *
 * @param options What the list hands the export
 *
 * @returns A function that exports and tells whether the file was made
 */
export function useListExcelExport(options: IListExcelExportOptions): () => boolean {
  const exportItems = useExportToExcel(options.toasterId)
  return () => {
    options.onStart?.()
    const made = exportItems(
      () => {
        const selected = options.selectedItems() ?? []
        const items = selected.length > 0 ? selected : options.shownItems()
        return options.toExported ? options.toExported(items) : items
      },
      options.columns,
      {
        name: options.name,
        fileNamePart: options.fileNamePart,
        measurementsSheetConfiguration: options.measurementsSheetConfiguration
      }
    )
    options.onEnd?.(made)
    return made
  }
}
