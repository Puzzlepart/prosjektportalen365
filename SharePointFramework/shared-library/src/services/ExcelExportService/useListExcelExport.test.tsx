// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The workbook is the service's, tested in its own file; here the
// service records what it is handed, and fails when a test asks it to.
jest.mock('./index', () => ({
  __esModule: true,
  default: { configure: jest.fn(), export: jest.fn() }
}))

import { FluentProvider, Toaster } from '@fluentui/react-components'
import { act, cleanup, render } from '@testing-library/react'
import * as React from 'react'
import { TelemetryProvider } from '../../telemetry'
import { startTestTelemetry } from '../../telemetry/__fixtures__/testFixtures'
import ExcelExportService from '.'
import { IListExcelExportOptions, useListExcelExport } from './useListExcelExport'

/**
 * The lists' one export (D58): the selected rows, or else the rows the list shows, in the list's
 * export form, under the list's name; the list's own start and end around it, the end told
 * whether the file was made. How the export itself is counted and told is `useExportToExcel`'s.
 */
const columns = [{ key: 'Title', fieldName: 'Title', name: 'Tittel', minWidth: 100 }]
const shown = [{ Title: 'Alfa' }, { Title: 'Bravo' }]

function exportWith(options: Partial<IListExcelExportOptions>) {
  let exportToExcel: () => boolean
  /** Captures the export function under the toaster's and the telemetry's contexts. */
  const Probe: React.FC = () => {
    exportToExcel = useListExcelExport({
      toasterId: 'export-toaster',
      selectedItems: () => undefined,
      shownItems: () => shown,
      columns,
      name: 'Leveranser',
      ...options
    })
    return null
  }
  render(
    <TelemetryProvider component='DynamicListWebPart'>
      <FluentProvider>
        <Toaster toasterId='export-toaster' />
        <Probe />
      </FluentProvider>
    </TelemetryProvider>
  )
  let made: boolean
  act(() => {
    made = exportToExcel()
  })
  return made
}

/** The rows the service was handed. */
const exported = () => (ExcelExportService.export as jest.Mock).mock.calls[0][0]

beforeEach(() => startTestTelemetry())

afterEach(async () => {
  cleanup()
  // The toaster keeps a timer for the toast; let it settle before the next test.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
  jest.clearAllMocks()
})

describe('useListExcelExport', () => {
  it('exports the rows the list shows, under its name and the view, and tells that the file was made', () => {
    expect(exportWith({ fileNamePart: 'Aktive' })).toBe(true)
    expect(exported()).toEqual(shown)
    expect(ExcelExportService.configure).toHaveBeenCalledWith({ name: 'Leveranser' })
    expect(ExcelExportService.export).toHaveBeenCalledWith(shown, columns, 'Aktive')
  })

  it('exports the selected rows when there are any, and the shown ones when the selection is empty', () => {
    exportWith({ selectedItems: () => [{ Title: 'Bravo' }] })
    expect(exported()).toEqual([{ Title: 'Bravo' }])
    jest.clearAllMocks()
    exportWith({ selectedItems: () => [] })
    expect(exported()).toEqual(shown)
  })

  it("exports the rows in the list's export form", () => {
    exportWith({
      toExported: (items) => items.map((item) => ({ ...item, Title: item.Title.toUpperCase() }))
    })
    expect(exported()).toEqual([{ Title: 'ALFA' }, { Title: 'BRAVO' }])
  })

  it("runs the list's own start and end around the export, and tells the end when the file was not made", () => {
    const calls: string[] = []
    exportWith({ onStart: () => calls.push('start'), onEnd: (made) => calls.push(`end ${made}`) })
    expect(calls).toEqual(['start', 'end true'])
    ;(ExcelExportService.export as jest.Mock).mockImplementationOnce(() => {
      throw new Error('Arbeidsboken kunne ikke lages')
    })
    const failed: string[] = []
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    const made = exportWith({
      onStart: () => failed.push('start'),
      onEnd: (made) => failed.push(`end ${made}`)
    })
    expect(made).toBe(false)
    expect(failed).toEqual(['start', 'end false'])
    ;(console.error as jest.Mock).mockRestore()
  })
})
