import { act, renderHook } from '@testing-library/react'
import strings from 'ProjectWebPartsStrings'
import { ARCHIVE_LOG_OPERATION, ARCHIVE_LOG_STATUS } from '../../../data/archiveLog'
import type { IArchiveItemHistory } from '../../../data/SPDataAdapter/types'
import { useArchiveSelection } from './useArchiveSelection'
import { IArchiveConfiguration, IArchiveDocumentFilters, IArchiveItem } from './types'

const doc = (id: number, title: string, extra: Partial<IArchiveItem> = {}): IArchiveItem => ({
  id,
  title,
  type: 'file',
  selected: false,
  ...extra
})
const list = (id: string, title: string, extra: Partial<IArchiveItem> = {}): IArchiveItem => ({
  id,
  title,
  type: 'list',
  selected: false,
  itemCount: 1,
  ...extra
})
const history = (title: string, date = new Date(2026, 10, 1)): IArchiveItemHistory => ({
  date,
  status: ARCHIVE_LOG_STATUS.archived,
  operation: ARCHIVE_LOG_OPERATION.manual,
  titleAtTimeOfArchive: title
})

interface IRenderOptions {
  documents?: IArchiveItem[]
  lists?: IArchiveItem[]
  history?: Map<string, IArchiveItemHistory>
  currentPhaseId?: string
  initialSelection?: IArchiveConfiguration
  filters?: IArchiveDocumentFilters
}

/**
 * Renders the selection's logic as the selection step does, with its items fixed for the test (a
 * new array per render would read as new items) and the filters changeable through `rerender`.
 * `reported()` is the configuration it last reported.
 */
function renderSelection(options: IRenderOptions = {}) {
  const onConfigurationChange = jest.fn()
  const props = {
    documents: options.documents ?? [],
    lists: options.lists ?? [],
    history: options.history,
    currentPhaseId: options.currentPhaseId,
    initialSelection: options.initialSelection,
    onConfigurationChange
  }
  const rendered = renderHook(
    ({ filters }: { filters?: IArchiveDocumentFilters }) => useArchiveSelection(props, filters),
    { initialProps: { filters: options.filters } }
  )
  const section = (key: 'documents' | 'lists') =>
    rendered.result.current.sections.find((s) => s.key === key)
  const titles = (key: 'documents' | 'lists') => section(key).items.map((item) => item.title)
  const reported = (): IArchiveConfiguration => onConfigurationChange.mock.lastCall[0]
  const reportedTitles = () => {
    const { documents, lists } = reported()
    return [...documents, ...lists].map((item) => item.title)
  }
  return { ...rendered, section, titles, reported, reportedTitles }
}

/**
 * The selection the manual archive and the phase change's archive step share: which documents and
 * lists show, which are chosen, and what is reported up as the archive's configuration. Search and
 * filters narrow only what shows; what was chosen stays chosen.
 */
describe('useArchiveSelection', () => {
  it("shows the phase's documents and those without a phase, every document without a phase given, and the lists", () => {
    const documents = [
      doc(1, 'Mandat.docx', { projectPhaseId: 'konsept' }),
      doc(2, 'Plan.docx', { projectPhaseId: 'planlegge' }),
      doc(3, 'Notat.docx', { projectPhaseId: '' }),
      doc(4, 'Logg.xlsx'),
      doc(5, 'Referat.docx', { projectPhaseId: '  ' })
    ]
    const lists = [list('l1', 'Risikoer')]
    const inPhase = renderSelection({ documents, lists, currentPhaseId: 'konsept' })
    expect(inPhase.titles('documents')).toEqual([
      'Notat.docx',
      'Logg.xlsx',
      'Referat.docx',
      'Mandat.docx'
    ])
    expect(inPhase.titles('lists')).toEqual(['Risikoer'])
    expect(inPhase.section('documents').title).toBe(strings.ArchiveDocumentsSection)
    expect(inPhase.section('lists').title).toBe(strings.ArchiveListsSection)

    const manual = renderSelection({ documents, lists })
    expect(manual.titles('documents')).toEqual(documents.map((d) => d.title))
  })

  it("stamps an item with its last archiving, found by the item's id, then its URL, then its title", () => {
    const byId = history('Gammelt navn.docx')
    const byUrl = history('B.docx')
    const byTitle = history('C.docx')
    const { section } = renderSelection({
      documents: [
        doc(1, 'A.docx', { spItemId: 'guid-a', url: '/Dokumenter/A.docx' }),
        doc(2, 'B.docx', { spItemId: 'guid-b', url: '/Dokumenter/B.docx' }),
        doc(3, 'C.docx', { spItemId: 'guid-c' }),
        doc(4, 'D.docx', { spItemId: 'guid-d' })
      ],
      history: new Map([
        ['guid-a', byId],
        // A row whose title is another item's must not take the item found by id.
        ['A.docx', history('Annet.docx')],
        ['/Dokumenter/B.docx', byUrl],
        ['C.docx', byTitle]
      ])
    })
    expect(section('documents').items.map((item) => item.previousArchive)).toEqual([
      byId,
      byUrl,
      byTitle,
      undefined
    ])
  })

  it('chooses an item and lets it go again, and leaves an item that cannot be archived', () => {
    const { result, reportedTitles, section } = renderSelection({
      documents: [doc(1, 'Mandat.docx'), doc(2, 'Notat.docx', { disabled: true })],
      lists: [list('l1', 'Risikoer')]
    })
    expect(reportedTitles()).toEqual([])
    act(() => result.current.toggleItemSelection('documents', 1))
    act(() => result.current.toggleItemSelection('lists', 'l1'))
    act(() => result.current.toggleItemSelection('documents', 2))
    expect(reportedTitles()).toEqual(['Mandat.docx', 'Risikoer'])
    expect(section('documents').items.map((item) => item.selected)).toEqual([true, false])
    act(() => result.current.toggleItemSelection('documents', 1))
    expect(reportedTitles()).toEqual(['Risikoer'])
  })

  it('narrows the documents by their title or type, by their types and by whether they can be archived', () => {
    const documents = [
      doc(1, 'Mandat.docx', { documentTypeId: 'styring', documentTypeName: 'Styringsdokument' }),
      doc(2, 'Avtale.pdf', { documentTypeId: 'kontrakt', documentTypeName: 'Kontrakt' }),
      doc(3, 'Notat.docx', { disabled: true })
    ]
    const { rerender, titles } = renderSelection({ documents })
    const show = (filters: IArchiveDocumentFilters) => {
      rerender({ filters })
      return titles('documents')
    }
    expect(show({ searchTerm: '  MANDAT ' })).toEqual(['Mandat.docx'])
    expect(show({ searchTerm: 'kontrakt' })).toEqual(['Avtale.pdf'])
    expect(show({ documentTypeIds: ['styring', 'kontrakt'] })).toEqual([
      'Mandat.docx',
      'Avtale.pdf'
    ])
    expect(show({ archiveStatuses: ['nonArchivable'] })).toEqual(['Notat.docx'])
    expect(show({ archiveStatuses: ['archivable'] })).toEqual(['Mandat.docx', 'Avtale.pdf'])
    expect(show({ archiveStatuses: ['archivable', 'nonArchivable'] })).toEqual(
      documents.map((d) => d.title)
    )
    expect(show({ searchTerm: 'avtale', documentTypeIds: ['styring'] })).toEqual([])
    expect(show({})).toEqual(documents.map((d) => d.title))
  })

  it('keeps reporting a chosen document the search hides', () => {
    const { result, rerender, reportedTitles, titles } = renderSelection({
      documents: [doc(1, 'Mandat.docx'), doc(2, 'Budsjett.xlsx')]
    })
    act(() => result.current.toggleItemSelection('documents', 1))
    rerender({ filters: { searchTerm: 'budsjett' } })
    expect(titles('documents')).toEqual(['Budsjett.xlsx'])
    expect(reportedTitles()).toEqual(['Mandat.docx'])
  })

  it('chooses every shown document that can be archived from the header, and lets them go again, leaving the hidden ones as they were', () => {
    const { result, rerender, reportedTitles, section } = renderSelection({
      documents: [
        doc(1, 'Mandat.docx'),
        doc(2, 'Mandatgrunnlag.docx'),
        doc(3, 'Mandatnotat.docx', { disabled: true }),
        doc(4, 'Budsjett.xlsx')
      ]
    })
    act(() => result.current.toggleItemSelection('documents', 4))
    rerender({ filters: { searchTerm: 'mandat' } })
    expect(section('documents')).toMatchObject({
      selectedCount: 0,
      allSelected: false,
      someSelected: false
    })

    act(() => result.current.toggleSectionSelectAll('documents'))
    expect(reportedTitles()).toEqual(['Mandat.docx', 'Mandatgrunnlag.docx', 'Budsjett.xlsx'])
    expect(section('documents')).toMatchObject({
      selectedCount: 2,
      allSelected: true,
      someSelected: false
    })

    act(() => result.current.toggleItemSelection('documents', 2))
    expect(section('documents')).toMatchObject({ allSelected: false, someSelected: true })

    act(() => result.current.toggleSectionSelectAll('documents'))
    act(() => result.current.toggleSectionSelectAll('documents'))
    expect(reportedTitles()).toEqual(['Budsjett.xlsx'])
  })

  it('does nothing from the header of a section where nothing can be archived', () => {
    const { result, reportedTitles, section } = renderSelection({
      lists: [list('l1', 'Tom liste', { itemCount: 0, disabled: true })]
    })
    act(() => result.current.toggleSectionSelectAll('lists'))
    expect(reportedTitles()).toEqual([])
    expect(section('lists')).toMatchObject({ allSelected: false, someSelected: false })
  })

  it("offers each named type of the phase's documents once, by name", () => {
    const { result } = renderSelection({
      currentPhaseId: 'konsept',
      documents: [
        doc(1, 'A.docx', { documentTypeId: 'k', documentTypeName: 'Kontrakt' }),
        doc(2, 'B.docx', { documentTypeId: 'k', documentTypeName: 'Kontrakt' }),
        doc(3, 'C.docx', { documentTypeId: 'a', documentTypeName: 'Avtale' }),
        // A type whose term no longer resolves has no name to filter by.
        doc(4, 'D.docx', { documentTypeId: 'gone' }),
        doc(5, 'E.docx', {
          documentTypeId: 'r',
          documentTypeName: 'Rapport',
          projectPhaseId: 'planlegge'
        })
      ]
    })
    expect(result.current.documentTypeOptions).toEqual([
      { id: 'a', name: 'Avtale' },
      { id: 'k', name: 'Kontrakt' }
    ])
  })

  it('starts from the selection it is given, as the step does when the user comes back to it', () => {
    const documents = [doc(1, 'Mandat.docx'), doc(2, 'Plan.docx')]
    const lists = [list('l1', 'Risikoer')]
    const { reportedTitles, section } = renderSelection({
      documents,
      lists,
      initialSelection: { documents: [documents[1]], lists }
    })
    expect(reportedTitles()).toEqual(['Plan.docx', 'Risikoer'])
    expect(section('documents').items.map((item) => item.selected)).toEqual([false, true])
    expect(section('lists').allSelected).toBe(true)
  })
})
