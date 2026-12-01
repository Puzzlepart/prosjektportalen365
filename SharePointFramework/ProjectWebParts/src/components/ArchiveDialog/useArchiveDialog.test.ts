// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The data adapter writes to the hub's archive log; here it
// records each entry and answers with the error `answers` gives its title, or none.
const written: any[] = []
const answers: Record<string, Error> = {}
jest.mock('../../data', () => {
  const writeToArchiveLog = (entry: any) => {
    written.push(entry)
    return Promise.resolve(answers[entry.title] ?? null)
  }
  return { __esModule: true, default: { writeToArchiveLog } }
})
// An English page: what the log stores must not follow the page's language (D4).
jest.mock('ProjectWebPartsStrings', () => ({
  ...jest.requireActual('ProjectWebPartsStrings'),
  ArchiveLogStatusSuccess: 'Archived',
  ArchiveLogStatusError: 'Error',
  ArchiveLogStatusWarning: 'Warning',
  ArchiveLogStatusInProgress: 'To archive',
  ArchiveLogScopeDocument: 'Document',
  ArchiveLogScopeList: 'List',
  ArchiveLogOperationPhaseTransition: 'Phase Transition',
  ArchiveLogOperationManual: 'Manual archive'
}))
jest.mock('./useArchiveDialogData', () => ({
  useArchiveDialogData: () => ({
    documents: [],
    lists: [],
    history: new Map(),
    hasDocumentTypes: false,
    isLoading: false,
    error: undefined,
    refresh: () => undefined
  })
}))

import { act, renderHook } from '@testing-library/react'
import { useArchiveDialog } from './useArchiveDialog'

const file = (title: string): any => ({
  id: title,
  spItemId: `id-${title}`,
  title,
  url: `/sites/p/Dokumenter/${title}`,
  type: 'file'
})
const list = (title: string): any => ({
  id: title,
  spItemId: `id-${title}`,
  title,
  url: `/sites/p/Lists/${title}`,
  type: 'list'
})
const selection = {
  documents: [file('Mandat.docx'), file('Budsjett.xlsx')],
  lists: [list('Usikkerhet')]
}

/** Renders the dialog's logic open on a project, with `selection` chosen. */
function renderDialog() {
  const rendered = renderHook(() =>
    useArchiveDialog({ open: true, webUrl: '/sites/p', onDismiss: () => undefined })
  )
  act(() => rendered.result.current.setConfig(selection))
  return rendered
}

beforeEach(() => {
  written.length = 0
  for (const title of Object.keys(answers)) delete answers[title]
})

/**
 * The manual archive writes an entry to the hub's archive log for each chosen document and list.
 * The hub answers a refused entry with its error rather than throwing (`writeToArchiveLog`), so
 * the run counts that answer as a failure, and «Prøv igjen» writes only the failed entries again
 * (F1).
 */
describe('useArchiveDialog', () => {
  it('reports success when the hub takes every entry', async () => {
    const { result } = renderDialog()
    await act(() => result.current.handleConfirm())
    expect(written.map(({ title }) => title)).toEqual([
      'Mandat.docx',
      'Budsjett.xlsx',
      'Usikkerhet'
    ])
    expect(result.current.progress).toEqual({
      documents: { current: 2, total: 2, failed: 0 },
      lists: { current: 1, total: 1, failed: 0 },
      status: 'success'
    })
    expect(result.current.view).toBe('completed')
  })

  it('counts an entry the hub answers with an error as failed', async () => {
    answers['Budsjett.xlsx'] = Object.assign(new Error('403 FORBIDDEN'), { status: 403 })
    const { result } = renderDialog()
    await act(() => result.current.handleConfirm())
    expect(result.current.progress).toEqual({
      documents: { current: 2, total: 2, failed: 1 },
      lists: { current: 1, total: 1, failed: 0 },
      status: 'error'
    })
  })

  it('writes only the failed entries again when the user tries again', async () => {
    answers['Budsjett.xlsx'] = new Error('503 SERVICE UNAVAILABLE')
    const { result } = renderDialog()
    await act(() => result.current.handleConfirm())
    delete answers['Budsjett.xlsx']
    written.length = 0
    await act(() => result.current.handleConfirm())
    expect(written.map(({ title }) => title)).toEqual(['Budsjett.xlsx'])
    expect(result.current.progress).toEqual({
      documents: { current: 1, total: 1, failed: 0 },
      lists: { current: 0, total: 0, failed: 0 },
      status: 'success'
    })
  })

  it('stores the manual operation and the status the archive flow picks up (D4)', async () => {
    const { result } = renderDialog()
    await act(() => result.current.handleConfirm())
    expect(written.map(({ status, operation }) => [status, operation])).toEqual(
      Array(3).fill(['Til arkiv', 'Manuell arkivering'])
    )
  })
})
