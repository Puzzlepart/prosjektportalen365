// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The archive status reads the project's archive log through its
// hook, which hands the test what `archive` holds. Fluent positions an open popover against its
// trigger, which is slow under jsdom (see the testing guide): the popover is a stand-in that shows
// its surface while open, named as it is told, and records whether it was asked to trap focus.
const popover: { trapFocus?: boolean } = {}
jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const React = jest.requireActual('react')
  const PopoverContext = React.createContext({ open: false })
  /** Records focus trapping and shares open state without positioning the popover. */
  const Popover = ({ open, trapFocus, children }: any) => {
    popover.trapFocus = trapFocus
    return React.createElement(PopoverContext.Provider, { value: { open } }, children)
  }
  /** Leaves the archive status trigger available to the test. */
  const PopoverTrigger = ({ children }: any) => children
  /** Shows the open archive details with their accessible dialog name. */
  const PopoverSurface = ({ children, ...props }: any) =>
    React.useContext(PopoverContext).open
      ? React.createElement('div', { role: 'dialog', 'aria-label': props['aria-label'] }, children)
      : null
  return { __esModule: true, ...actual, Popover, PopoverTrigger, PopoverSurface }
})
const archive: { operations: any[] } = { operations: [] }
jest.mock('./useArchiveStatus', () => ({
  useArchiveStatus: () => ({
    archiveInfo: { lastArchiveDate: new Date(2026, 9, 1), operations: archive.operations },
    operations: archive.operations,
    aggregateCounts: { success: 0, pending: 0, error: 0, warning: 2 },
    intent: 'warning',
    open: true,
    fluentProviderId: 'fp-archive-status',
    handleOpenChange: jest.fn(),
    refresh: jest.fn(),
    shouldHide: false
  })
}))

import { useRestoreFocusTarget } from '@fluentui/react-components'
import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'ProjectWebPartsStrings'
import * as React from 'react'
import { formatDate, getContrastRatio } from 'pp365-shared-library'
import { ArchiveSection } from '../ArchiveSection'
import { ProjectInformationContextProvider } from '../context'
import { OPEN_DIALOG, PROPERTIES_UPDATED } from '../reducer'
import {
  ARCHIVE_LOG_OPERATION,
  ARCHIVE_LOG_SCOPE,
  ARCHIVE_LOG_STATUS
} from '../../../data/archiveLog'
import { IArchiveOperation } from '../../../data/SPDataAdapter/types'
import { ArchiveStatusDetails } from './ArchiveStatusDetails'
import { ARCHIVE_STATUS_COLORS } from './ArchiveStatusDetails/useArchiveStatusDetails'

// The real hook, which the component tests above stand in for.
const { useArchiveStatus } = jest.requireActual('./useArchiveStatus')

/** Renders the archive section with the web part's archive switches. */
function renderSection(props: Record<string, unknown>) {
  return render(
    <ProjectInformationContextProvider value={{ props, state: {}, dispatch: jest.fn() } as any}>
      <ArchiveSection />
    </ProjectInformationContextProvider>
  )
}

/**
 * The archive section of the project information: its heading, the button that starts a manual
 * archive, and the archive status, a message with the last archiving which opens the operations
 * behind it in a popover. A page from before «Bruk arkivfunksjonalitet» that showed the status
 * with the old switch keeps it, without the button, until an editor sets the new one (F8).
 */
describe('ArchiveSection', () => {
  it('keeps the status, without «Start arkivering», on a page that showed it with the old switch', () => {
    archive.operations = []
    renderSection({ hideArchiveStatus: false })
    expect(
      screen.getByRole('heading', { level: 3, name: strings.ArchiveSectionTitle })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('dialog', { name: strings.ArchiveStatusHeaderText })
    ).toBeInTheDocument()
    expect(screen.queryByText(strings.ArchiveStartButtonLabel)).toBeNull()
  })

  it('shows no archive where the old switch hid the status, or the new one is off', () => {
    for (const props of [
      {},
      { hideArchiveStatus: true },
      { useArchive: false, hideArchiveStatus: false }
    ]) {
      const { container, unmount } = renderSection(props)
      expect(container).toBeEmptyDOMElement()
      unmount()
    }
  })

  it('heads the section at level 3, and opens the operations in a dialog named by them, holding the focus (WCAG 1.3.1, 2.4.3)', () => {
    archive.operations = [
      {
        operation: 'Fasebytte',
        date: new Date(2026, 9, 1),
        message: '',
        documentCount: 2,
        listCount: 0,
        totalItems: 2,
        scopes: [
          { scope: ARCHIVE_LOG_SCOPE.document, count: 2, status: ARCHIVE_LOG_STATUS.warning }
        ]
      }
    ]
    const dispatch = jest.fn()
    render(
      <ProjectInformationContextProvider
        value={{ props: { useArchive: true }, state: {}, dispatch } as any}
      >
        <ArchiveSection />
      </ProjectInformationContextProvider>
    )
    // The section sits under the web part's own heading, as the parent projects do.
    expect(
      screen.getByRole('heading', { level: 3, name: strings.ArchiveSectionTitle })
    ).toBeInTheDocument()
    const dialog = screen.getByRole('dialog', { name: strings.ArchiveStatusHeaderText })
    expect(dialog).toBeInTheDocument()
    expect(popover.trapFocus).toBe(true)
    // The status's colour is its icon's, and the text takes none of its own: in the warning's
    // orange it read 2:1 (WCAG 1.4.3).
    const tag = screen.getByText(strings.ArchiveLogStatusWarning).closest('.fui-Tag') as HTMLElement
    expect(tag.style.color).toBe('')
    expect(tag.querySelector('svg')).toHaveStyle({
      color: ARCHIVE_STATUS_COLORS[ARCHIVE_LOG_STATUS.warning]
    })
    fireEvent.click(screen.getByText(strings.ArchiveStartButtonLabel).closest('button'))
    expect(dispatch).toHaveBeenCalledWith(OPEN_DIALOG('ArchiveDialog'))
  })
})

/**
 * An operation of the archive log as the status groups it: its scopes with their counts and
 * statuses.
 */
function operation(
  scopes: [string, number, string][],
  extra: Partial<IArchiveOperation> = {}
): IArchiveOperation {
  return {
    operation: ARCHIVE_LOG_OPERATION.manual,
    date: new Date(2026, 10, 1),
    message: '',
    documentCount: 0,
    listCount: 0,
    totalItems: 0,
    scopes: scopes.map(([scope, count, status]) => ({ scope, count, status })),
    ...extra
  }
}

const { document: DOCUMENT, list: LIST } = ARCHIVE_LOG_SCOPE
const {
  archived: ARCHIVED,
  toArchive: TO_ARCHIVE,
  error: ERROR,
  warning: WARNING
} = ARCHIVE_LOG_STATUS

describe('ArchiveSection, the focus', () => {
  it('gives the focus back to «Start arkivering» when the dialog it opened closes (WCAG 2.4.3)', () => {
    // The dialog opens from state, after the click, so Fluent has no trigger of its own to give
    // the focus back to, and it was left on the page's start (F7).
    let target: ReturnType<typeof useRestoreFocusTarget>
    /** Reads the attributes Fluent marks a restore target with. */
    const Probe: React.FC = () => {
      target = useRestoreFocusTarget()
      return null
    }
    render(<Probe />)
    archive.operations = []
    renderSection({ useArchive: true })
    const [attribute, value] = Object.entries(target)[0]
    expect(screen.getByText(strings.ArchiveStartButtonLabel).closest('button')).toHaveAttribute(
      attribute,
      value
    )
  })
})

/**
 * The status's logic: the log's entries counted by status, the message's intent from the worst
 * of them, when the status shows, and «Oppdater».
 */
describe('useArchiveStatus', () => {
  /** Renders the hook in a project information with the given switches and data. */
  function renderStatus(props: Record<string, unknown>, state: Record<string, unknown>) {
    const dispatch = jest.fn()
    const wrapper: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
      <ProjectInformationContextProvider value={{ props, state, dispatch } as any}>
        {children}
      </ProjectInformationContextProvider>
    )
    const { result } = renderHook(() => useArchiveStatus(), { wrapper })
    return { result, dispatch }
  }
  const withLog = (operations: IArchiveOperation[]) => ({
    data: { archiveStatus: { lastArchiveDate: new Date(2026, 10, 1), operations } }
  })

  it('counts the entries by status over every operation and scope, and takes the worst for the intent', () => {
    const counted = renderStatus(
      { useArchive: true },
      withLog([
        operation([
          [DOCUMENT, 3, ARCHIVED],
          [LIST, 1, TO_ARCHIVE]
        ]),
        operation([[DOCUMENT, 2, WARNING]]),
        // A value the log does not know is counted nowhere.
        operation([[DOCUMENT, 4, 'Ukjent']])
      ])
    ).result.current
    expect(counted.aggregateCounts).toEqual({ success: 3, pending: 1, warning: 2, error: 0 })
    expect(counted.intent).toBe('warning')
    expect(counted.shouldHide).toBe(false)

    expect(
      renderStatus(
        { useArchive: true },
        withLog([operation([[DOCUMENT, 1, ERROR]]), operation([[DOCUMENT, 1, WARNING]])])
      ).result.current.intent
    ).toBe('error')
    expect(
      renderStatus({ useArchive: true }, withLog([operation([[DOCUMENT, 1, TO_ARCHIVE]])])).result
        .current.intent
    ).toBe('info')
  })

  it('hides the status where the archive is off, while the data loads, and where the log has nothing', () => {
    const log = withLog([operation([[DOCUMENT, 1, ARCHIVED]])])
    const hidden = (props: Record<string, unknown>, state: Record<string, unknown>) =>
      renderStatus(props, state).result.current.shouldHide
    expect(hidden({}, log)).toBe(true)
    expect(hidden({ useArchive: true }, {})).toBe(true)
    expect(hidden({ useArchive: true }, { data: { archiveStatus: null } })).toBe(true)
    expect(hidden({ useArchive: true }, log)).toBe(false)
    // A page that showed the status with the old switch keeps it (F8).
    expect(hidden({ hideArchiveStatus: false }, log)).toBe(false)
  })

  it('reads the data again on «Oppdater», and opens and closes the details', () => {
    const { result, dispatch } = renderStatus({ useArchive: true }, withLog([]))
    result.current.refresh()
    expect(dispatch).toHaveBeenCalledWith(PROPERTIES_UPDATED({ refetch: true }))
    expect(result.current.open).toBe(false)
    act(() => result.current.handleOpenChange(undefined, { open: true }))
    expect(result.current.open).toBe(true)
    act(() => result.current.handleOpenChange(undefined, { open: false }))
    expect(result.current.open).toBe(false)
  })
})

/**
 * The details behind the status: the summary with its bar, the filters by status, and the
 * operations, newest first, sortable by their headers.
 */
describe('ArchiveStatusDetails', () => {
  const phaseChange = operation([[DOCUMENT, 2, ARCHIVED]], {
    operation: ARCHIVE_LOG_OPERATION.phaseTransition,
    date: new Date(2026, 9, 1),
    documentCount: 2,
    message: 'Fra Konsept-fase til Planlegge-fase'
  })
  const failed = operation(
    [
      [DOCUMENT, 1, ERROR],
      [LIST, 1, ARCHIVED]
    ],
    { date: new Date(2026, 10, 1), documentCount: 1, listCount: 1 }
  )
  const waiting = operation([[DOCUMENT, 1, TO_ARCHIVE]], {
    date: new Date(2026, 10, 15),
    documentCount: 1
  })

  /** Renders the details of three operations, and returns the refresh's mock. */
  function renderDetails(operations = [phaseChange, failed, waiting]) {
    const onRefresh = jest.fn()
    const rendered = render(
      <ArchiveStatusDetails
        operations={operations}
        totalEntries={6}
        successCount={3}
        pendingCount={1}
        errorCount={1}
        warningCount={0}
        onRefresh={onRefresh}
      />
    )
    return { ...rendered, onRefresh }
  }
  /** The date of each row of the operations, in the order shown. */
  const shownDates = () =>
    within(screen.getByRole('table', { name: strings.ArchiveStatusHeaderText }))
      .getAllByRole('row')
      .slice(1)
      .map((row) => (row as HTMLTableRowElement).cells[0].textContent)
  const dates = (...operations: IArchiveOperation[]) =>
    operations.map(({ date }) => formatDate(date))

  it('lists the operations newest first, with their operation, status and counts, and turns the order from the header', () => {
    renderDetails()
    expect(shownDates()).toEqual(dates(waiting, failed, phaseChange))
    const rows = within(screen.getByRole('table', { name: strings.ArchiveStatusHeaderText }))
      .getAllByRole('row')
      .slice(1)
    expect(rows[1]).toHaveTextContent(strings.ArchiveLogOperationManual)
    expect(rows[1]).toHaveTextContent(strings.ArchiveLogStatusError)
    expect(rows[2]).toHaveTextContent(strings.ArchiveLogOperationPhaseTransition)
    expect(rows[2]).toHaveTextContent('Fra Konsept-fase til Planlegge-fase')
    fireEvent.click(screen.getByText(strings.ArchiveStatusColumnTime))
    expect(shownDates()).toEqual(dates(phaseChange, failed, waiting))
  })

  it('narrows the operations by status, a failed one by its error or warning, and says when none match', () => {
    renderDetails()
    const chip = (name: string) => screen.getByRole('button', { name })
    fireEvent.click(chip(strings.ArchiveLogStatusError))
    expect(shownDates()).toEqual(dates(failed))
    fireEvent.click(chip(strings.ArchiveLogStatusInProgress))
    expect(shownDates()).toEqual(dates(waiting))
    fireEvent.click(chip(strings.ArchiveLogStatusSuccess))
    expect(shownDates()).toEqual(dates(failed, phaseChange))
    fireEvent.click(chip(strings.ArchiveStatusFilterAll))
    expect(shownDates()).toEqual(dates(waiting, failed, phaseChange))
    cleanup()

    renderDetails([phaseChange])
    fireEvent.click(chip(strings.ArchiveLogStatusInProgress))
    expect(screen.getByText(strings.ArchiveStatusEmpty)).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('sums the entries, shows their split in a bar, and reads again on «Oppdater»', () => {
    const { onRefresh } = renderDetails()
    expect(screen.getByText('6')).toBeInTheDocument()
    expect(screen.getByText(strings.ArchiveStatusSummaryLabel)).toBeInTheDocument()
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '3')
    expect(bar).toHaveAttribute('aria-valuemax', '5')
    fireEvent.click(screen.getByLabelText(strings.ArchiveRefreshLabel))
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('has what axe finds today (F7, slice 5)', async () => {
    // The headers of the documents' and the lists' counts are sort buttons holding an icon alone
    // (`aria-command-name`), and the split bar has no name (`aria-progressbar-name`). Slice 5 of
    // `docs/plans/archive-tests-and-a11y.md` fixes them and turns this into
    // `toHaveNoViolations()`.
    const { container } = renderDetails()
    const { violations } = await axeComponent(container)
    expect([...new Set(violations.map(({ id }) => id))].sort()).toEqual([
      'aria-command-name',
      'aria-progressbar-name'
    ])
  })
})

describe('ARCHIVE_STATUS_COLORS', () => {
  it("gives each status icon 3:1 against the row its tag sits in, where the warning's orange had 1.8:1 (WCAG 1.4.11)", () => {
    // The tag is an outline on the table's row, which is darkest when hovered
    // (colorSubtleBackgroundHover).
    for (const color of Object.values(ARCHIVE_STATUS_COLORS)) {
      expect(getContrastRatio(color, '#f5f5f5')).toBeGreaterThanOrEqual(3)
    }
  })
})
