import { Toast, ToastBody, ToastTitle, useToastController } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { useCallback } from 'react'
import { useTelemetry } from '../../telemetry/TelemetryContext'
import { IListColumn } from '../../types'
// The service by its folder, as callers' tests mock it: `jest.mock` of
// `pp365-shared-library/lib/services/ExcelExportService` then reaches this hook too.
import ExcelExportService from '.'
import { IExcelExportServiceConfiguration } from './IExcelExportServiceConfiguration'

/**
 * What an export is named, and what its workbook holds besides the rows.
 */
export interface IExportToExcelOptions {
  /**
   * The workbook's name, which starts the file name: the web part's title, or the list's.
   */
  name: string

  /**
   * Added to the file name after the name, before the date: the view's title.
   */
  fileNamePart?: string

  /**
   * The measurements sheet of an aggregated overview with measurements.
   */
  measurementsSheetConfiguration?: IExcelExportServiceConfiguration['measurementsSheetConfiguration']
}

/**
 * Exports rows to an Excel file, with the values as they are: the export service rounds and
 * formats them. An export that returns is counted for usage statistics, and one that fails by its
 * error code, for the web part the hook runs in. A failed export is told in a toast in
 * `toasterId`'s toaster. The portfolio overview, the aggregated overview and the dynamic list
 * export through it.
 *
 * @param toasterId The toaster of the web part, which its toolbar renders
 *
 * @returns A function that exports the rows `getItems` gives with `columns`, and tells whether
 * the file was made. The rows are got inside the export, so a row that cannot be read fails the
 * export as the workbook would.
 */
export function useExportToExcel(
  toasterId: string
): (
  getItems: () => Record<string, any>[],
  columns: IListColumn[],
  options: IExportToExcelOptions
) => boolean {
  const { dispatchToast } = useToastController(toasterId)
  const telemetry = useTelemetry()

  return useCallback(
    (getItems, columns, { name, fileNamePart, measurementsSheetConfiguration }) => {
      try {
        const items = getItems()
        // The service is shared by every web part on the page, so it is configured as it runs. A
        // configuration without a measurements sheet leaves the key out, so the default stands.
        ExcelExportService.configure(
          measurementsSheetConfiguration ? { name, measurementsSheetConfiguration } : { name }
        )
        ExcelExportService.export(items, columns, fileNamePart)
        telemetry.track('excel.exported')
        return true
      } catch (error) {
        telemetry.trackError(error)
        // eslint-disable-next-line no-console
        console.error(error)
        dispatchToast(
          <Toast>
            <ToastTitle>{strings.ExcelExportErrorTitle}</ToastTitle>
            <ToastBody>{strings.ExcelExportErrorMessage}</ToastBody>
          </Toast>,
          { intent: 'error' }
        )
        return false
      }
    },
    [dispatchToast, telemetry]
  )
}
