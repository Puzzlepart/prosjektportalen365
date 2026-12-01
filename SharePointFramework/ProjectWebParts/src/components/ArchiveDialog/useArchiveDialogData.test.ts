// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The data adapter reads the project's documents, lists and terms
// and the hub's archive log; here each read is a mock the test answers.
const adapter = {
  clearCache: jest.fn(),
  getTermFieldContext: jest.fn(),
  getDocumentsForArchive: jest.fn(),
  getListsForArchive: jest.fn(),
  getArchiveHistoryForItems: jest.fn(),
  project: { getDocumentTypes: jest.fn(), getPhases: jest.fn() }
}
jest.mock('../../data', () => ({ __esModule: true, default: adapter }))

import { act, renderHook, waitFor } from '@testing-library/react'
import { ARCHIVE_LOG_OPERATION, ARCHIVE_LOG_STATUS } from '../../data/archiveLog'
import { useArchiveDialogData } from './useArchiveDialogData'

const file = (id: number, title: string, extra: Record<string, unknown> = {}) => ({
  id,
  spItemId: `guid-${id}`,
  title,
  url: `/sites/p/Dokumenter/${title}`,
  type: 'file' as const,
  ...extra
})
const history = new Map([
  [
    'guid-1',
    {
      date: new Date(2026, 10, 1),
      status: ARCHIVE_LOG_STATUS.archived,
      operation: ARCHIVE_LOG_OPERATION.manual
    }
  ]
])

beforeEach(() => {
  jest.resetAllMocks()
  adapter.getTermFieldContext.mockImplementation((field: string) =>
    Promise.resolve({ termSetId: `set-${field}` })
  )
  adapter.project.getDocumentTypes.mockResolvedValue([
    { id: 'kontrakt', name: 'Kontrakt', isArchiveable: true },
    { id: 'notat', name: 'Notat', isArchiveable: false }
  ])
  adapter.project.getPhases.mockResolvedValue([{ id: 'konsept', name: 'Konsept' }])
  adapter.getDocumentsForArchive.mockResolvedValue([
    file(1, 'Avtale.pdf', { documentTypeId: 'kontrakt', projectPhaseId: 'konsept' }),
    file(2, 'Notat.docx', { documentTypeId: 'notat' }),
    file(3, 'Skisse.png')
  ])
  adapter.getListsForArchive.mockResolvedValue([
    { id: 'l1', title: 'Risikoer', type: 'list', itemCount: 4 },
    { id: 'l2', title: 'Tom liste', type: 'list', itemCount: 0 }
  ])
  adapter.getArchiveHistoryForItems.mockResolvedValue(history)
})

/** Renders the dialog's reads for a project, open or closed. */
function renderData(open = true) {
  return renderHook(({ enabled }) => useArchiveDialogData('/sites/p', enabled), {
    initialProps: { enabled: open }
  })
}

/**
 * What the manual archive dialog reads when it opens: the project's documents and lists, the
 * names of their phases and types, and the log's history of them. It reads through the cache
 * when it opens, and past it on «Oppdater»; a read that fails shows as an error, not as nothing
 * to archive (F6).
 */
describe('useArchiveDialogData', () => {
  it('reads nothing while the dialog is closed', () => {
    renderData(false)
    expect(adapter.getDocumentsForArchive).not.toHaveBeenCalled()
    expect(adapter.getArchiveHistoryForItems).not.toHaveBeenCalled()
  })

  it('names the phase and type of each document, and lets only the archiveable types and lists with items be chosen', async () => {
    const { result } = renderData()
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(
      result.current.documents.map(({ title, phaseName, documentTypeName, disabled }) => ({
        title,
        phaseName,
        documentTypeName,
        disabled
      }))
    ).toEqual([
      {
        title: 'Avtale.pdf',
        phaseName: 'Konsept',
        documentTypeName: 'Kontrakt',
        disabled: false
      },
      { title: 'Notat.docx', phaseName: undefined, documentTypeName: 'Notat', disabled: true },
      { title: 'Skisse.png', phaseName: undefined, documentTypeName: undefined, disabled: true }
    ])
    expect(result.current.lists.map(({ title, disabled }) => [title, disabled])).toEqual([
      ['Risikoer', false],
      ['Tom liste', true]
    ])
    expect(result.current.documents.every((item) => item.selected === false)).toBe(true)
    expect(result.current.history).toBe(history)
    expect(result.current.hasDocumentTypes).toBe(true)
    expect(result.current.error).toBeUndefined()
    expect(adapter.getArchiveHistoryForItems).toHaveBeenCalledWith('/sites/p')
    expect(adapter.project.getDocumentTypes).toHaveBeenCalledWith('set-GtDocumentType', false)
    expect(adapter.project.getPhases).toHaveBeenCalledWith('set-GtProjectPhase')
  })

  it('reads through the cache when it opens, past it on «Oppdater», and through it again when it opens next', async () => {
    const { result, rerender } = renderData()
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(adapter.getDocumentsForArchive).toHaveBeenLastCalledWith(false)
    expect(adapter.getListsForArchive).toHaveBeenLastCalledWith(false)
    expect(adapter.clearCache).not.toHaveBeenCalled()

    act(() => result.current.refresh())
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(adapter.clearCache).toHaveBeenCalledTimes(1)
    expect(adapter.getDocumentsForArchive).toHaveBeenLastCalledWith(true)
    expect(adapter.getListsForArchive).toHaveBeenLastCalledWith(true)
    expect(adapter.project.getDocumentTypes).toHaveBeenLastCalledWith('set-GtDocumentType', true)

    rerender({ enabled: false })
    rerender({ enabled: true })
    await waitFor(() => expect(adapter.getDocumentsForArchive).toHaveBeenCalledTimes(3))
    expect(adapter.getDocumentsForArchive).toHaveBeenLastCalledWith(false)
    expect(adapter.clearCache).toHaveBeenCalledTimes(1)
  })

  it('shows a failed read as an error rather than nothing to archive, and reads again on «Prøv igjen» (F6)', async () => {
    adapter.getDocumentsForArchive.mockRejectedValueOnce(
      Object.assign(new Error('403 FORBIDDEN'), { status: 403 })
    )
    adapter.getListsForArchive.mockRejectedValueOnce('lists unavailable')
    const { result } = renderData()
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.error?.message).toBe('403 FORBIDDEN')
    expect(result.current.documents).toEqual([])

    act(() => result.current.refresh())
    expect(result.current.error).toBeUndefined()
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.error).toBeUndefined()
    expect(result.current.documents.map((item) => item.title)).toEqual([
      'Avtale.pdf',
      'Notat.docx',
      'Skisse.png'
    ])
  })

  it('wraps a read that fails with something other than an error', async () => {
    adapter.getArchiveHistoryForItems.mockRejectedValueOnce('hub unavailable')
    const { result } = renderData()
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.error).toBeInstanceOf(Error)
    expect(result.current.error.message).toBe('hub unavailable')
  })

  it('drops what arrives after the dialog closed', async () => {
    let answer: (documents: unknown[]) => void = () => undefined
    adapter.getDocumentsForArchive.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve
      })
    )
    const { result, rerender } = renderData()
    rerender({ enabled: false })
    await act(() => Promise.resolve(answer([file(9, 'Sent.docx')])))
    expect(result.current.documents).toEqual([])
    expect(result.current.isLoading).toBe(true)
  })
})
