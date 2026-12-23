// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The workbook is the service's, tested in its own file; here the
// service records what it is handed.
jest.mock('./index', () => ({
  __esModule: true,
  default: { configure: jest.fn(), export: jest.fn() }
}))

import { FluentProvider, Toaster } from '@fluentui/react-components'
import { act, cleanup, render, screen } from '@testing-library/react'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { TelemetryProvider } from '../../telemetry'
import { countedTelemetry, startTestTelemetry } from '../../telemetry/__fixtures__/testFixtures'
import ExcelExportService from '.'
import { IExportToExcelOptions, useExportToExcel } from './useExportToExcel'

/**
 * The one export to Excel of the lists (the portfolio overview, the aggregated overview, the
 * dynamic list): the rows and columns as handed, under the name given and with the file named
 * after the view when asked; an export that returns is counted once for the web part, and a failed
 * one tells the user and is counted once as an error. What each list exports is tested with the
 * list.
 */
const columns = [
  { key: 'Title', fieldName: 'Title', name: 'Tittel', minWidth: 100 },
  { key: 'Cost', fieldName: 'Cost', name: 'Kostnad', minWidth: 100, dataType: 'number' }
]
const items = [
  { Title: 'Alfa', Cost: 1234.567 },
  { Title: 'Bravo', Cost: 0 }
]

const TOASTER_ID = 'export-toaster'

function exportWith(options: IExportToExcelOptions) {
  let exportToExcel: ReturnType<typeof useExportToExcel>
  /** Captures the export function under the toaster's and the telemetry's contexts. */
  const Probe: React.FC = () => {
    exportToExcel = useExportToExcel(TOASTER_ID)
    return null
  }
  render(
    <TelemetryProvider component='DynamicListWebPart'>
      <FluentProvider>
        <Toaster toasterId={TOASTER_ID} />
        <Probe />
      </FluentProvider>
    </TelemetryProvider>
  )
  let made: boolean
  act(() => {
    made = exportToExcel(() => items, columns, options)
  })
  return made
}

beforeEach(() => startTestTelemetry())

afterEach(async () => {
  cleanup()
  // The toaster keeps a timer for the toast; let it settle before the next test.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
  jest.clearAllMocks()
})

describe('useExportToExcel', () => {
  it('exports the rows and columns as handed, under the name and the view, and counts it', () => {
    expect(exportWith({ name: 'Risikoer', fileNamePart: 'Alle elementer' })).toBe(true)
    expect(ExcelExportService.configure).toHaveBeenCalledWith({ name: 'Risikoer' })
    expect(ExcelExportService.export).toHaveBeenCalledWith(items, columns, 'Alle elementer')
    expect(countedTelemetry().usage).toEqual({ 'DynamicListWebPart excel.exported': 1 })
  })

  it('adds the measurements sheet when one is given', () => {
    const measurementsSheetConfiguration = {
      renameKeys: { Title: { name: 'Måling' } },
      titleKey: 'Tittel'
    }
    exportWith({ name: 'Gevinstoversikt', measurementsSheetConfiguration })
    expect(ExcelExportService.configure).toHaveBeenCalledWith({
      name: 'Gevinstoversikt',
      measurementsSheetConfiguration
    })
    expect(ExcelExportService.export).toHaveBeenCalledWith(items, columns, undefined)
  })

  it('fails the export as the workbook would when the rows cannot be got', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined)
    let made: boolean
    /** Exports rows whose reading throws. */
    const Probe: React.FC = () => {
      const exportToExcel = useExportToExcel(TOASTER_ID)
      React.useEffect(() => {
        made = exportToExcel(
          () => {
            throw new SyntaxError('Unexpected token in JSON')
          },
          columns,
          { name: 'Gevinstoversikt' }
        )
      }, [])
      return null
    }
    render(
      <TelemetryProvider component='PortfolioAggregationWebPart'>
        <FluentProvider>
          <Toaster toasterId={TOASTER_ID} />
          <Probe />
        </FluentProvider>
      </TelemetryProvider>
    )
    expect(made).toBe(false)
    expect(ExcelExportService.export).not.toHaveBeenCalled()
    expect(await screen.findByText(strings.ExcelExportErrorTitle)).toBeInTheDocument()
    expect(countedTelemetry().errors).toEqual({ 'PortfolioAggregationWebPart unknown': 1 })
    consoleError.mockRestore()
  })

  it('tells the user, counts the error once and reports no file when the export fails', async () => {
    ;(ExcelExportService.export as jest.Mock).mockImplementationOnce(() => {
      throw new Error('Feil i arbeidsboken')
    })
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(exportWith({ name: 'Risikoer' })).toBe(false)
    expect(await screen.findByText(strings.ExcelExportErrorTitle)).toBeInTheDocument()
    expect(screen.getByText(strings.ExcelExportErrorMessage)).toBeInTheDocument()
    expect(countedTelemetry().usage).toEqual({})
    // The workbook is built in the browser: its errors have no HTTP status to be counted by.
    expect(countedTelemetry().errors).toEqual({ 'DynamicListWebPart unknown': 1 })
    consoleError.mockRestore()
  })
})
