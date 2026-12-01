// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The dialog reads its documents and lists through
// `useArchiveDialogData`, which hands the test what `data` holds, and writes to the hub's archive
// log through the data adapter, which `writeToArchiveLog` answers.
const data: Record<string, any> = {}
jest.mock('./useArchiveDialogData', () => ({ useArchiveDialogData: () => data }))
const writeToArchiveLog = jest.fn()
jest.mock('../../data', () => ({
  __esModule: true,
  default: { writeToArchiveLog: (entry: unknown) => writeToArchiveLog(entry) }
}))

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'ProjectWebPartsStrings'
import { format, formatDate } from 'pp365-shared-library'
import * as React from 'react'
import { ARCHIVE_LOG_OPERATION, ARCHIVE_LOG_STATUS, archiveLogText } from '../../data/archiveLog'
import { ArchiveDialog } from './ArchiveDialog'
import { ArchiveProgress } from './ArchiveProgress'
import { ArchiveSelection } from './ArchiveSelection/ArchiveSelection'
import { SelectionSummary } from './ArchiveSelection/SelectionSummary'
import { IArchiveConfiguration, IArchiveItem } from './ArchiveSelection/types'

/**
 * The rules axe finds broken in what a test rendered, by id. The archive's surfaces are audited
 * in slice 5 of `docs/plans/archive-tests-and-a11y.md` (F7): until a surface is fixed, its test
 * lists what axe finds today, so that a new violation fails here, and slice 5 turns the list into
 * `toHaveNoViolations()`.
 */
async function axeRules(element: Element): Promise<string[]> {
  const { violations } = await axeComponent(element)
  return [...new Set(violations.map(({ id }) => id))].sort()
}

/**
 * What axe finds in the selection today (F7): its checks have no name (`label`), and the header
 * of the indicator column is a sort button with nothing in it (`aria-command-name`).
 */
const SELECTION_FINDINGS = ['aria-command-name', 'label']
/** What axe finds in the progress today (F7): its bars have no name. */
const PROGRESS_FINDINGS = ['aria-progressbar-name']

const item = (
  id: string | number,
  title: string,
  type: 'file' | 'list',
  extra: Partial<IArchiveItem> = {}
): IArchiveItem => ({
  id,
  spItemId: `guid-${id}`,
  title,
  url: `/sites/p/${type === 'file' ? 'Dokumenter' : 'Lists'}/${title}`,
  type,
  selected: false,
  ...extra
})
const mandat = item(1, 'Mandat.docx', 'file', {
  documentTypeId: 'styring',
  documentTypeName: 'Styringsdokument'
})
const notat = item(2, 'Notat.docx', 'file', {
  disabled: true,
  documentTypeId: 'notat',
  documentTypeName: 'Notat'
})
const risks = item('l1', 'Risikoer', 'list', { itemCount: 3 })

/** The documents table and its checks: the header's first, then the rows by name. */
function documentsTable() {
  const table = screen.getByRole('table', { name: strings.ArchiveDocumentsSection })
  return { table, checks: within(table).getAllByRole('checkbox') }
}

/** A button by its visible text, without computing the whole tree's roles. */
const button = (text: string) => screen.getByText(text).closest('button')

beforeEach(() => {
  Object.assign(data, {
    documents: [mandat, notat],
    lists: [risks],
    history: new Map(),
    hasDocumentTypes: true,
    isLoading: false,
    error: undefined,
    refresh: jest.fn()
  })
  writeToArchiveLog.mockReset().mockResolvedValue(null)
})

// Fluent positions its tooltips and surfaces after a test's last step; let that finish first.
afterEach(async () => {
  cleanup()
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
})

/** Renders the manual archive dialog open on a project. */
function renderDialog() {
  const onDismiss = jest.fn()
  const onArchived = jest.fn()
  render(<ArchiveDialog open webUrl='/sites/p' onDismiss={onDismiss} onArchived={onArchived} />)
  return { onDismiss, onArchived }
}

/**
 * The manual archive dialog («Start arkivering» in Prosjektinformasjon): the choice of documents
 * and lists, the confirmation, the progress while the entries are written to the hub's archive
 * log, and the result; a failed read, a project with nothing to archive, and the question before
 * a choice is thrown away.
 */
describe('ArchiveDialog', () => {
  it('walks from the choice through the confirmation to a finished archive, keeping the choice on the way back', async () => {
    const { onArchived, onDismiss } = renderDialog()
    expect(screen.getByText(strings.ArchiveViewTitle)).toBeInTheDocument()
    expect(button(strings.ArchiveContinueText)).toBeDisabled()
    expect(await axeRules(screen.getByRole('alertdialog'))).toEqual(SELECTION_FINDINGS)

    fireEvent.click(documentsTable().checks[1])
    fireEvent.click(button(strings.ArchiveContinueText))
    expect(screen.getByText(strings.ArchiveConfirmQuestion)).toBeInTheDocument()
    expect(screen.getByText(format(strings.ArchiveSummaryDocumentCount, 1))).toBeInTheDocument()
    expect(screen.getByText(format(strings.ArchiveSummaryListCount, 0))).toBeInTheDocument()
    expect(screen.getByTitle('Mandat.docx')).toBeInTheDocument()
    expect(await axeRules(screen.getByRole('alertdialog'))).toEqual([])

    fireEvent.click(button(strings.ArchiveBackButton))
    expect(documentsTable().checks[1]).toBeChecked()
    fireEvent.click(button(strings.ArchiveContinueText))
    fireEvent.click(button(strings.Yes))

    expect(await screen.findByText(strings.ArchiveCompletedSubText)).toBeInTheDocument()
    expect(screen.getByText(strings.ArchiveCompletedTitle)).toBeInTheDocument()
    expect(writeToArchiveLog).toHaveBeenCalledTimes(1)
    expect(writeToArchiveLog.mock.calls[0][0]).toMatchObject({
      title: 'Mandat.docx',
      status: ARCHIVE_LOG_STATUS.toArchive,
      operation: ARCHIVE_LOG_OPERATION.manual,
      webUrl: '/sites/p',
      reference: '/sites/p/Dokumenter/Mandat.docx',
      itemId: 'guid-1'
    })
    expect(onArchived).toHaveBeenCalledTimes(1)
    expect(await axeRules(screen.getByRole('alertdialog'))).toEqual(PROGRESS_FINDINGS)

    fireEvent.click(button(strings.CloseText))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('shows the progress while it writes, with no way out, then what failed, and writes that again on «Prøv igjen»', async () => {
    let answer: (error: Error | null) => void = () => undefined
    writeToArchiveLog.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve
        })
    )
    renderDialog()
    fireEvent.click(documentsTable().checks[1])
    fireEvent.click(
      within(screen.getByRole('table', { name: strings.ArchiveListsSection })).getAllByRole(
        'checkbox'
      )[1]
    )
    fireEvent.click(button(strings.ArchiveContinueText))
    fireEvent.click(button(strings.Yes))

    expect(await screen.findByText(strings.ArchiveProgressTitle)).toBeInTheDocument()
    expect(screen.getByText(strings.ArchiveProgressSubText)).toBeInTheDocument()
    // A document and a list, neither written yet.
    expect(screen.getAllByText('0 / 1')).toHaveLength(2)
    expect(screen.queryByLabelText(strings.CloseText)).toBeNull()
    expect(screen.queryByText(strings.CancelText)).toBeNull()
    expect(await axeRules(screen.getByRole('alertdialog'))).toEqual(PROGRESS_FINDINGS)

    await act(() => Promise.resolve(answer(new Error('503 SERVICE UNAVAILABLE'))))
    expect(await screen.findByText(strings.ArchiveProcessErrorText)).toBeInTheDocument()
    expect(screen.getByText(strings.ArchivePartialNote)).toBeInTheDocument()
    expect(screen.queryByText(strings.ArchiveCompletedSubText)).toBeNull()

    fireEvent.click(button(strings.ArchiveRetryText))
    expect(await screen.findByText(strings.ArchiveCompletedSubText)).toBeInTheDocument()
    expect(writeToArchiveLog.mock.calls.map(([entry]) => entry.title)).toEqual([
      'Mandat.docx',
      'Risikoer',
      'Mandat.docx'
    ])
  })

  it('shows a failed read with «Prøv igjen» and nothing to go on with, and a project with nothing to archive as such', () => {
    Object.assign(data, { documents: [], lists: [], error: new Error('403 FORBIDDEN') })
    renderDialog()
    expect(screen.getByText(strings.ArchiveDataErrorText)).toBeInTheDocument()
    expect(button(strings.ArchiveContinueText)).toBeDisabled()
    fireEvent.click(button(strings.ArchiveRetryText))
    expect(data.refresh).toHaveBeenCalledTimes(1)
    cleanup()

    data.error = undefined
    renderDialog()
    expect(screen.getByText(strings.ArchiveSummaryEmpty)).toBeInTheDocument()
    expect(screen.getByText(strings.ArchiveSummaryEmptyHelp)).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('reads again past the cache from the button by its title', () => {
    renderDialog()
    fireEvent.click(screen.getByLabelText(strings.ArchiveRefreshLabel))
    expect(data.refresh).toHaveBeenCalledTimes(1)
  })

  it('closes at once with nothing chosen, and asks first with something chosen, keeping it on «Tilbake»', async () => {
    const { onDismiss } = renderDialog()
    fireEvent.click(button(strings.CancelText))
    expect(onDismiss).toHaveBeenCalledTimes(1)

    fireEvent.click(documentsTable().checks[1])
    fireEvent.click(button(strings.CancelText))
    expect(screen.getByText(strings.ArchiveCloseConfirmTitle)).toBeInTheDocument()
    expect(screen.getByText(format(strings.ArchiveCloseConfirmMessage, 1))).toBeInTheDocument()
    const question = screen.getByText(strings.ArchiveCloseConfirmTitle).closest('[role]')
    expect(await axeRules(question)).toEqual([])

    fireEvent.click(button(strings.ArchiveCloseConfirmKeep))
    await waitFor(() => expect(screen.queryByText(strings.ArchiveCloseConfirmTitle)).toBeNull())
    // Fluent hides the dialog behind the question from assistive technology (`aria-hidden`), and
    // gives it back as the focus returns to it, which jsdom on a loaded machine did not do within
    // seconds. Here the choice must be kept; that the dialog reads again is the browser's to show
    // (slice 5 of docs/plans/archive-tests-and-a11y.md).
    const documents = screen.getByRole('table', {
      name: strings.ArchiveDocumentsSection,
      hidden: true
    })
    expect(within(documents).getAllByRole('checkbox', { hidden: true })[1]).toBeChecked()
    expect(onDismiss).toHaveBeenCalledTimes(1)

    fireEvent.click(button(strings.CancelText))
    fireEvent.click(button(strings.ArchiveCloseConfirmDiscard))
    expect(onDismiss).toHaveBeenCalledTimes(2)
  })
})

const budget = item(11, 'Budsjett.xlsx', 'file', {
  documentTypeId: 'okonomi',
  documentTypeName: 'Økonomi',
  dateModified: '2026-11-20T10:00:00Z',
  previousArchive: {
    date: new Date('2026-11-10T10:00:00Z'),
    status: ARCHIVE_LOG_STATUS.archived,
    operation: ARCHIVE_LOG_OPERATION.manual,
    titleAtTimeOfArchive: 'Budsjett v1.xlsx'
  }
})
const contract = item(12, 'Avtale.pdf', 'file', {
  documentTypeId: 'kontrakt',
  documentTypeName: 'Kontrakt'
})
const memo = item(13, 'Notat.docx', 'file', {
  disabled: true,
  documentTypeId: 'notat',
  documentTypeName: 'Notat'
})
const selectionDocuments = [budget, contract, memo]
const selectionLists = [risks, item('l2', 'Tom liste', 'list', { itemCount: 0, disabled: true })]

/** Renders the selection on its own, as both the dialog and the phase change's step use it. */
function renderSelection(props: Partial<React.ComponentProps<typeof ArchiveSelection>> = {}) {
  let reported: IArchiveConfiguration
  render(
    <ArchiveSelection
      documents={selectionDocuments}
      lists={selectionLists}
      hasDocumentTypes
      onConfigurationChange={(configuration) => {
        reported = configuration
      }}
      {...props}
    />
  )
  return {
    reportedTitles: () =>
      [...reported.documents, ...reported.lists].map((chosen: IArchiveItem) => chosen.title)
  }
}

/** The titles of the documents table's rows, in the order shown. */
const documentRows = () =>
  within(documentsTable().table)
    .getAllByText(/\.(xlsx|pdf|docx)$/)
    .map((title) => title.textContent)

/**
 * The choice of documents and lists, shared by the manual archive and the phase change: a
 * table per section, sorted by name, with a check per row and one in the header for every row
 * shown; a search and the documents' types; the last archiving of each item; what cannot be
 * archived, and why.
 */
describe('ArchiveSelection', () => {
  it('sorts the documents by name, and turns the order from the header', () => {
    renderSelection()
    expect(documentRows()).toEqual(['Avtale.pdf', 'Budsjett.xlsx', 'Notat.docx'])
    const name = screen.getAllByText(strings.ArchiveTableColumnName)[0].closest('th')
    expect(name).toHaveAttribute('aria-sort', 'ascending')
    fireEvent.click(screen.getAllByText(strings.ArchiveTableColumnName)[0])
    expect(documentRows()).toEqual(['Notat.docx', 'Budsjett.xlsx', 'Avtale.pdf'])
    expect(name).toHaveAttribute('aria-sort', 'descending')
  })

  it('chooses every document that can be archived from the header, and counts the choice', () => {
    const { reportedTitles } = renderSelection()
    const [all, contractCheck, budgetCheck, memoCheck] = documentsTable().checks
    fireEvent.click(all)
    expect(reportedTitles()).toEqual(['Budsjett.xlsx', 'Avtale.pdf'])
    expect(contractCheck).toBeChecked()
    expect(budgetCheck).toBeChecked()
    expect(memoCheck).not.toBeChecked()
    expect(
      screen.getByLabelText(format(strings.ArchiveSectionSelectedCountAria, 2, 3))
    ).toHaveTextContent('2/3')
    fireEvent.click(memoCheck)
    expect(reportedTitles()).toEqual(['Budsjett.xlsx', 'Avtale.pdf'])
    fireEvent.click(all)
    expect(reportedTitles()).toEqual([])
  })

  it('narrows the documents by the search, says when nothing matches, and keeps the choice', () => {
    const { reportedTitles } = renderSelection()
    fireEvent.click(documentsTable().checks[2])
    const search = screen.getByPlaceholderText(strings.ArchiveSearchDocumentsPlaceholder)
    fireEvent.change(search, { target: { value: 'kontrakt' } })
    expect(documentRows()).toEqual(['Avtale.pdf'])
    fireEvent.change(search, { target: { value: 'finnes ikke' } })
    expect(screen.getByText(strings.ArchiveNoFilterResultsText)).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: strings.ArchiveDocumentsSection })).toBeNull()
    expect(reportedTitles()).toEqual(['Budsjett.xlsx'])
  })

  it('stamps a document with its last archiving, the name it had then, and a change since', () => {
    renderSelection()
    expect(
      screen.getByText(
        `${format(
          strings.ArchiveItemPreviouslyArchived,
          formatDate(budget.previousArchive.date),
          archiveLogText(ARCHIVE_LOG_STATUS.archived)
        )} ${format(strings.ArchiveItemPreviouslyArchivedAs, 'Budsjett v1.xlsx')}`
      )
    ).toBeInTheDocument()
    expect(screen.getAllByText(strings.ArchiveItemModifiedAfterArchive)).toHaveLength(1)
  })

  it('marks which documents can be archived and which cannot, and leaves those that cannot unchosen', () => {
    const { reportedTitles } = renderSelection()
    expect(screen.getAllByRole('img', { name: strings.ArchiveArchivableText })).toHaveLength(2)
    // The memo and the list without items.
    expect(screen.getAllByRole('img', { name: strings.ArchiveNotArchivableText })).toHaveLength(2)
    const [, , , memoCheck] = documentsTable().checks
    fireEvent.click(memoCheck)
    expect(memoCheck).not.toBeChecked()
    expect(reportedTitles()).toEqual([])
  })

  it("shows the documents' types where the library has them, and no column where it has not", () => {
    renderSelection()
    expect(screen.getByText(strings.ArchiveTableColumnDocumentType)).toBeInTheDocument()
    expect(screen.getByText('Kontrakt')).toBeInTheDocument()
    cleanup()
    renderSelection({ hasDocumentTypes: false })
    expect(screen.queryByText(strings.ArchiveTableColumnDocumentType)).toBeNull()
    cleanup()
    // Without the library's word, the documents' own types decide.
    renderSelection({ hasDocumentTypes: undefined })
    expect(screen.getByText(strings.ArchiveTableColumnDocumentType)).toBeInTheDocument()
  })

  it('folds the information about the archive open and shut', () => {
    renderSelection()
    const toggle = screen.getByText(strings.ArchiveInformationTitle).closest('button')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(strings.ArchiveInformationText)).toBeNull()
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(strings.ArchiveInformationText)).toBeInTheDocument()
    expect(toggle).toHaveTextContent(strings.ArchiveInformationShowLess)
  })

  it('shows a skeleton while it loads', () => {
    renderSelection({ isLoading: true })
    expect(screen.getByLabelText(strings.ArchiveLoadingText)).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('has what axe finds today (F7, slice 5)', async () => {
    const { container } = render(
      <ArchiveSelection
        documents={selectionDocuments}
        lists={selectionLists}
        hasDocumentTypes
        onConfigurationChange={() => undefined}
      />
    )
    expect(await axeRules(container)).toEqual(SELECTION_FINDINGS)
  })
})

/**
 * The recap of the choice in the confirmation (the dialog's and the phase change's), and the
 * progress of the writes.
 */
describe('SelectionSummary and ArchiveProgress', () => {
  it('counts the choice by section and lists it, or says that nothing is chosen', async () => {
    const { container } = render(
      <SelectionSummary
        total={2}
        documentsSelected={1}
        listsSelected={1}
        selectedItems={[mandat, risks]}
      />
    )
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText(strings.ArchiveSummarySelectedLabel)).toBeInTheDocument()
    expect(screen.getByText(format(strings.ArchiveSummaryDocumentCount, 1))).toBeInTheDocument()
    expect(screen.getByText(format(strings.ArchiveSummaryListCount, 1))).toBeInTheDocument()
    expect(screen.getByText(strings.ArchiveSummarySelectedItemsHeader)).toBeInTheDocument()
    expect(screen.getByTitle('Mandat.docx')).toBeInTheDocument()
    expect(screen.getByTitle('Risikoer')).toBeInTheDocument()
    expect(await axeRules(container)).toEqual([])
    cleanup()

    render(<SelectionSummary total={0} documentsSelected={0} listsSelected={0} />)
    expect(screen.getByText(strings.ArchiveSummaryEmpty)).toBeInTheDocument()
    expect(screen.getByText(strings.ArchiveSummaryEmptyHelp)).toBeInTheDocument()
    expect(screen.queryByText(strings.ArchiveSummarySelectedItemsHeader)).toBeNull()
  })

  it('shows the progress of each section that has items', async () => {
    const { container } = render(
      <ArchiveProgress
        documents={{ current: 1, total: 2, failed: 1 }}
        lists={{ current: 0, total: 0, failed: 0 }}
      />
    )
    expect(screen.getByText(strings.ArchiveDocumentsSection)).toBeInTheDocument()
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
    expect(screen.queryByText(strings.ArchiveListsSection)).toBeNull()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0.5')
    expect(await axeRules(container)).toEqual(PROGRESS_FINDINGS)
  })
})
