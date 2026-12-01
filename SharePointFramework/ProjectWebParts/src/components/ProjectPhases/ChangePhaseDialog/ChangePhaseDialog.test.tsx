// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The checklist update, the phase change, the hooks and the archive
// step's read reach SharePoint; all are stand-ins.
const mockUpdateChecklistItem = jest.fn()
const mockChangePhase = jest.fn()
const mockFetchArchiveData = jest.fn()
const mockWriteToArchiveLog = jest.fn()
jest.mock('../../../data', () => ({
  __esModule: true,
  default: {
    project: { updateChecklistItem: (...args: any[]) => mockUpdateChecklistItem(...args) },
    writeToArchiveLog: (...args: any[]) => mockWriteToArchiveLog(...args)
  }
}))
jest.mock('./Views/ArchiveView/fetchArchiveData', () => ({
  fetchArchiveData: (...args: any[]) => mockFetchArchiveData(...args)
}))
jest.mock('../useChangePhase', () => ({ useChangePhase: () => mockChangePhase }))
jest.mock('../usePhaseHooks', () => ({ usePhaseHooks: () => jest.fn() }))

import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'ProjectWebPartsStrings'
import { format } from 'pp365-shared-library'
import resource from 'SharedResources'
import * as React from 'react'
import { ProjectPhasesContext } from '../context'
import { ARCHIVE_LOG_OPERATION, ARCHIVE_LOG_SCOPE } from '../../../data/archiveLog'
import { checklistItem, phase } from '../testFixtures'
import { ChangePhaseDialog } from './ChangePhaseDialog'
import { announced } from 'pp365-jest-config/lib/announce'

/**
 * The change-phase dialog: the open checkpoints one by one with a comment and a status, the
 * summary of them, the confirmation, and the buttons that move between the steps or cancel. It is
 * rendered under an `AriaLiveAnnouncer`, as every root of ours is (`renderReact`), so what it
 * announces can be read from the announcer's live region. The archive step reads its documents and
 * lists itself when it opens (`mockFetchArchiveData`).
 */
function renderDialog(
  current: any,
  next: any,
  props: Record<string, any> = {},
  data: Record<string, any> = {}
) {
  const dispatch = jest.fn()
  render(
    <AriaLiveAnnouncer>
      <ProjectPhasesContext.Provider
        value={
          {
            state: {
              phase: current,
              confirmPhase: next,
              data: { phases: [current, next].filter(Boolean), phaseSitePages: [], ...data }
            },
            props: {
              useArchive: false,
              useDynamicHomepage: false,
              commentMinLength: 4,
              webAbsoluteUrl: '/sites/alfa',
              ...props
            },
            dispatch
          } as any
        }
      >
        <ChangePhaseDialog />
      </ProjectPhasesContext.Provider>
    </AriaLiveAnnouncer>
  )
  return dispatch
}

const planning = phase('p2', 'Planlegge')

/**
 * What axe finds in the archive step's selection today (F7, slice 5 of
 * `docs/plans/archive-tests-and-a11y.md`): its checks have no name, and the header of the
 * indicator column is a sort button with nothing in it. `ArchiveDialog.test.tsx` holds the same.
 */
const SELECTION_FINDINGS = ['aria-command-name', 'label']

/**
 * A button that cannot be used yet, but stays focusable so the keyboard and a screen reader reach
 * the reason in its title (`disabledFocusable`).
 */
function expectUnavailable(button: HTMLElement, reason?: string) {
  expect(button).toHaveAttribute('aria-disabled', 'true')
  expect(button).not.toHaveAttribute('disabled')
  if (reason) expect(button).toHaveAttribute('title', reason)
}

describe('ChangePhaseDialog', () => {
  beforeEach(() => {
    mockUpdateChecklistItem.mockReset().mockResolvedValue(undefined)
    mockChangePhase.mockReset().mockResolvedValue(undefined)
  })

  it('walks through the open checkpoints, needing a comment to leave one open or irrelevant', async () => {
    const user = userEvent.setup()
    const current = phase('p1', 'Konsept', {}, [
      checklistItem(1, 'Mandat godkjent'),
      checklistItem(2, 'Interessenter kartlagt', strings.StatusClosed, 'Ferdig'),
      checklistItem(3, 'Budsjett avklart')
    ])
    renderDialog(current, planning)
    expect(
      screen.getByText(format(strings.ChangePhaseDialogTitle, 'Planlegge'))
    ).toBeInTheDocument()
    const steps = screen.getByRole('list', { name: strings.Aria.ChecklistStepsLabel })
    expect(
      within(steps)
        .getAllByRole('listitem')
        .map((step) => step.textContent)
    ).toEqual(['1', '2', '3'])
    expect(screen.getByText('Mandat godkjent')).toBeInTheDocument()
    expectUnavailable(screen.getByRole('button', { name: strings.StatusNotRelevant }))
    expectUnavailable(screen.getByRole('button', { name: strings.StatusStillOpen }))
    expect(screen.getByRole('button', { name: strings.StatusClosed })).toBeEnabled()
    expect(screen.getByRole('button', { name: strings.Skip })).toBeEnabled()

    await user.type(screen.getByRole('textbox'), 'Ikke relevant her')
    expect(screen.getByRole('button', { name: strings.StatusNotRelevant })).not.toHaveAttribute(
      'aria-disabled'
    )
    await user.click(screen.getByRole('button', { name: strings.StatusNotRelevant }))
    await waitFor(() =>
      expect(mockUpdateChecklistItem).toHaveBeenCalledWith(resource.Lists_PhaseChecklist_Title, 1, {
        GtChecklistStatus: strings.StatusNotRelevant,
        GtComment: 'Ikke relevant her'
      })
    )
    expect(await screen.findByText('Budsjett avklart')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.StatusClosed }))
    expect(await screen.findByText('1. Mandat godkjent')).toBeInTheDocument()
    expect(screen.getByText('2. Interessenter kartlagt')).toBeInTheDocument()
    expect(screen.getByText('3. Budsjett avklart')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.MoveOn })).toBeInTheDocument()
  })

  it('locks the skip button when the checklist is mandatory', () => {
    const current = phase('p1', 'Konsept', { ChecklistMandatory: 'true' }, [
      checklistItem(1, 'Mandat godkjent')
    ])
    renderDialog(current, planning)
    expectUnavailable(
      screen.getByRole('button', { name: strings.Skip }),
      strings.ChecklistMandatory
    )
  })

  it('confirms the change without a checklist, and cancels', async () => {
    const user = userEvent.setup()
    const dispatch = renderDialog(phase('p1', 'Konsept'), planning)
    expect(screen.getByText(format(strings.ConfirmChangePhase, 'Planlegge'))).toBeInTheDocument()
    expect(
      screen.getByText(format(strings.ChangePhaseDialogSubtitle, 'Konsept', 'Planlegge'))
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.CancelText }))
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'DISMISS_CHANGE_PHASE_DIALOG' })
    )
  })

  it('changes the phase on yes and closes', async () => {
    const user = userEvent.setup()
    const dispatch = renderDialog(phase('p1', 'Konsept'), planning)
    await user.click(screen.getByRole('button', { name: strings.Yes }))
    await waitFor(() => expect(mockChangePhase).toHaveBeenCalledTimes(1))
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'DISMISS_CHANGE_PHASE_DIALOG' })
    )
  })

  it('is described by its subtitle, and in the confirmation by its question as well (Puzzlepart/prosjektportalen365-testing#126)', () => {
    // Only the title named the dialog; what it would do was read only by moving through it.
    const subtitle = format(strings.ChangePhaseDialogSubtitle, 'Konsept', 'Planlegge')
    renderDialog(phase('p1', 'Konsept', {}, [checklistItem(1, 'Mandat godkjent')]), planning)
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(subtitle)
  })

  it('is described in the confirmation by its subtitle and its question, and opens with the focus on itself (Puzzlepart/prosjektportalen365-testing#132)', async () => {
    renderDialog(phase('p1', 'Konsept'), planning)
    // On «Ja», a screen reader read the answer first and what it would do only by reading back.
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus())
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      `${format(strings.ChangePhaseDialogSubtitle, 'Konsept', 'Planlegge')} ${format(
        strings.ConfirmChangePhase,
        'Planlegge'
      )}`
    )
  })

  it('tells the first phase from a change between phases', () => {
    renderDialog(undefined, planning)
    expect(
      screen.getByText(format(strings.ChangeFirstPhaseDialogSubtitle, 'Planlegge'))
    ).toBeInTheDocument()
  })

  it('labels the comment, and shows the checkpoints as steps with the current one marked (WCAG 1.3.1, 3.3.2)', async () => {
    const current = phase('p1', 'Konsept', {}, [
      checklistItem(1, 'Mandat godkjent'),
      checklistItem(2, 'Budsjett avklart')
    ])
    renderDialog(current, planning)
    expect(screen.getByRole('textbox', { name: strings.CommentLabel })).toBeInTheDocument()
    // Steps, not tabs: choosing one did nothing, and no panel belonged to it.
    expect(screen.queryByRole('tab')).toBeNull()
    const steps = within(
      screen.getByRole('list', { name: strings.Aria.ChecklistStepsLabel })
    ).getAllByRole('listitem')
    expect(steps[0]).toHaveAttribute('aria-current', 'step')
    expect(steps[1]).not.toHaveAttribute('aria-current')
    expect(await axeComponent(screen.getByRole('dialog'))).toHaveNoViolations()
  })

  it('lets the keyboard reach why a status needs a comment first (WCAG 2.1.1)', async () => {
    const user = userEvent.setup()
    renderDialog(phase('p1', 'Konsept', {}, [checklistItem(1, 'Mandat godkjent')]), planning)
    const notRelevant = screen.getByRole('button', { name: strings.StatusNotRelevant })
    expectUnavailable(notRelevant, format(strings.CheckpointNotRelevantTooltipCommentEmpty, 4))
    await user.click(notRelevant)
    expect(mockUpdateChecklistItem).not.toHaveBeenCalled()
  })

  it('says how long the comment must be, in its hint and in why a status waits (WCAG 3.3.2, 3.3.3)', async () => {
    const user = userEvent.setup()
    renderDialog(phase('p1', 'Konsept', {}, [checklistItem(1, 'Mandat godkjent')]), planning, {
      commentMinLength: 2
    })
    const comment = screen.getByRole('textbox', { name: strings.CommentLabel })
    expect(comment).toHaveAccessibleDescription(format(strings.ChecklistCommentDescription, 2))
    // A comment, but too short: the reason names the length, not a missing comment.
    await user.type(comment, 'O')
    expectUnavailable(
      screen.getByRole('button', { name: strings.StatusNotRelevant }),
      format(strings.CheckpointNotRelevantTooltipCommentEmpty, 2)
    )
    expectUnavailable(
      screen.getByRole('button', { name: strings.StatusStillOpen }),
      format(strings.CheckpointStillOpenTooltipCommentEmpty, 2)
    )
    await user.type(comment, 'K')
    for (const name of [strings.StatusNotRelevant, strings.StatusStillOpen]) {
      expect(screen.getByRole('button', { name })).not.toHaveAttribute('aria-disabled')
    }
  })

  it('needs no comment, and gives no hint, when the minimum is 0', async () => {
    const user = userEvent.setup()
    renderDialog(phase('p1', 'Konsept', {}, [checklistItem(1, 'Mandat godkjent')]), planning, {
      commentMinLength: 0
    })
    const comment = screen.getByRole('textbox', { name: strings.CommentLabel })
    expect(comment).not.toHaveAccessibleDescription()
    for (const name of [strings.StatusNotRelevant, strings.StatusStillOpen]) {
      expect(screen.getByRole('button', { name })).not.toHaveAttribute('aria-disabled')
    }
    await user.click(screen.getByRole('button', { name: strings.StatusNotRelevant }))
    await waitFor(() =>
      expect(mockUpdateChecklistItem).toHaveBeenCalledWith(resource.Lists_PhaseChecklist_Title, 1, {
        GtChecklistStatus: strings.StatusNotRelevant,
        GtComment: ''
      })
    )
  })

  it('closes on Escape, but not while the phase is changing', async () => {
    const dispatch = renderDialog(phase('p1', 'Konsept'), planning)
    fireEvent.keyDown(screen.getByRole('button', { name: strings.Yes }), { key: 'Escape' })
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'DISMISS_CHANGE_PHASE_DIALOG' })
    )
  })

  it('stays open on a click outside it, which never closed it before', () => {
    const dispatch = renderDialog(phase('p1', 'Konsept'), planning)
    // Fluent reports a click on the backdrop as a request to close, as it does Escape; with the
    // handler that answers Escape, a stray click threw away the checklist.
    const backdrop = document.querySelector('.fui-DialogSurface__backdrop')
    expect(backdrop).not.toBeNull()
    fireEvent.click(backdrop)
    expect(dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'DISMISS_CHANGE_PHASE_DIALOG' })
    )
  })

  it('tells a screen reader that the phase is changing, and cannot be closed meanwhile (WCAG 4.1.3)', async () => {
    const user = userEvent.setup()
    mockChangePhase.mockImplementation(() => new Promise(() => undefined))
    const dispatch = renderDialog(phase('p1', 'Konsept'), planning)
    await user.click(screen.getByRole('button', { name: strings.Yes }))
    await waitFor(() =>
      expect(announced()).toContain(format(strings.ChangingPhaseDescription, 'Planlegge'))
    )
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'DISMISS_CHANGE_PHASE_DIALOG' })
    )
  })

  it("names each checkpoint's status in the summary, and says whether its comment shows (WCAG 1.1.1, 4.1.2)", async () => {
    const user = userEvent.setup()
    const current = phase('p1', 'Konsept', {}, [
      checklistItem(1, 'Mandat godkjent', strings.StatusClosed, 'Signert'),
      checklistItem(2, 'Budsjett avklart', strings.StatusNotRelevant, 'Dekkes av programmet')
    ])
    renderDialog(current, planning)
    expect(await screen.findByText('1. Mandat godkjent')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: strings.StatusClosed })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: strings.StatusNotRelevant })).toBeInTheDocument()
    const [show] = screen.getAllByRole('button', { name: strings.ShowCommentText })
    expect(show).toHaveAttribute('aria-expanded', 'false')
    await user.click(show)
    expect(screen.getByRole('button', { name: strings.HideCommentText })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByText('Signert')).toBeVisible()
    expect(await axeComponent(screen.getByRole('dialog'))).toHaveNoViolations()
  })

  it("names each of the archive step's tables by its section, and says which items are chosen (WCAG 4.1.2)", async () => {
    // The sections no longer fold: each is a table, named by its section, with a check per item.
    mockFetchArchiveData.mockReset().mockResolvedValue({
      documents: [{ id: 1, title: 'Plan.docx', type: 'file', selected: false }],
      lists: [{ id: 2, title: 'Risikoer', type: 'list', selected: false, itemCount: 3 }],
      history: new Map()
    })
    renderDialog(phase('p1', 'Konsept'), planning, { useArchive: true })
    const documents = await screen.findByRole('table', { name: strings.ArchiveDocumentsSection })
    expect(within(documents).getByText('Plan.docx')).toBeInTheDocument()
    const lists = screen.getByRole('table', { name: strings.ArchiveListsSection })
    expect(within(lists).getByText('Risikoer')).toBeInTheDocument()
    const [, risks] = within(lists).getAllByRole('checkbox')
    expect(risks).not.toBeChecked()
    fireEvent.click(risks)
    expect(risks).toBeChecked()
  })

  it('reads the archive step fresh when it opens, shows a read that failed, and reads again on «Prøv igjen»', async () => {
    mockFetchArchiveData
      .mockReset()
      .mockRejectedValueOnce(Object.assign(new Error('403 FORBIDDEN'), { status: 403 }))
      .mockResolvedValueOnce({
        documents: [{ id: 1, title: 'Plan.docx', type: 'file', selected: false }],
        lists: [],
        history: new Map()
      })
    renderDialog(phase('p1', 'Konsept'), planning, { useArchive: true })
    expect(await screen.findByText(strings.ArchiveDataErrorText)).toBeInTheDocument()
    expect(screen.queryByText('Plan.docx')).toBeNull()
    fireEvent.click(screen.getByText(strings.ArchiveRetryText))
    expect(await screen.findByText('Plan.docx')).toBeInTheDocument()
    expect(mockFetchArchiveData.mock.calls).toEqual([
      ['/sites/alfa', true],
      ['/sites/alfa', true]
    ])
  })

  it('confirms what goes to the archive with the phase, keeps the choice on «Tilbake», and writes it to the log on «Ja»', async () => {
    mockFetchArchiveData.mockReset().mockResolvedValue({
      documents: [
        {
          id: 1,
          spItemId: 'guid-1',
          title: 'Plan.docx',
          url: '/sites/alfa/Dokumenter/Plan.docx',
          type: 'file',
          selected: false
        }
      ],
      lists: [{ id: 'l1', title: 'Risikoer', type: 'list', selected: false, itemCount: 3 }],
      history: new Map()
    })
    mockWriteToArchiveLog.mockReset().mockResolvedValue(null)
    renderDialog(phase('p1', 'Konsept'), planning, { useArchive: true })
    const documents = await screen.findByRole('table', { name: strings.ArchiveDocumentsSection })
    const { violations } = await axeComponent(screen.getByRole('dialog'))
    expect([...new Set(violations.map(({ id }) => id))].sort()).toEqual(SELECTION_FINDINGS)
    fireEvent.click(within(documents).getAllByRole('checkbox')[1])
    fireEvent.click(screen.getByText(strings.ArchiveContinueText))

    expect(screen.getByText(format(strings.ConfirmChangePhase, 'Planlegge'))).toBeInTheDocument()
    expect(screen.getByText(format(strings.ArchiveSummaryDocumentCount, 1))).toBeInTheDocument()
    expect(screen.getByText(format(strings.ArchiveSummaryListCount, 0))).toBeInTheDocument()
    expect(screen.getByTitle('Plan.docx')).toBeInTheDocument()
    expect(await axeComponent(screen.getByRole('dialog'))).toHaveNoViolations()

    fireEvent.click(screen.getByText(strings.ArchiveBackButton))
    const again = await screen.findByRole('table', { name: strings.ArchiveDocumentsSection })
    expect(within(again).getAllByRole('checkbox')[1]).toBeChecked()
    fireEvent.click(screen.getByText(strings.ArchiveContinueText))
    fireEvent.click(screen.getByText(strings.Yes))

    await waitFor(() => expect(mockChangePhase).toHaveBeenCalledWith(null))
    expect(mockWriteToArchiveLog).toHaveBeenCalledTimes(1)
    expect(mockWriteToArchiveLog.mock.calls[0][0]).toMatchObject({
      title: 'Plan.docx',
      operation: ARCHIVE_LOG_OPERATION.phaseTransition,
      scope: ARCHIVE_LOG_SCOPE.document,
      webUrl: '/sites/alfa',
      reference: '/sites/alfa/Dokumenter/Plan.docx',
      itemId: 'guid-1',
      fromPhase: 'Konsept',
      toPhase: 'Planlegge'
    })
  })

  it('changes the phase without writing to the log when nothing was chosen to archive', async () => {
    mockFetchArchiveData.mockReset().mockResolvedValue({
      documents: [{ id: 1, title: 'Plan.docx', type: 'file', selected: false }],
      lists: [],
      history: new Map()
    })
    mockWriteToArchiveLog.mockReset().mockResolvedValue(null)
    renderDialog(phase('p1', 'Konsept'), planning, { useArchive: true })
    await screen.findByRole('table', { name: strings.ArchiveDocumentsSection })
    fireEvent.click(screen.getByText(strings.ArchiveContinueText))
    expect(screen.queryByText(strings.ArchiveSummarySelectedItemsHeader)).toBeNull()
    fireEvent.click(screen.getByText(strings.Yes))
    await waitFor(() => expect(mockChangePhase).toHaveBeenCalledWith(null))
    expect(mockWriteToArchiveLog).not.toHaveBeenCalled()
  })
})
