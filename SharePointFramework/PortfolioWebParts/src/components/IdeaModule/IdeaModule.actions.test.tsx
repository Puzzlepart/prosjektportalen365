// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The workbook is the shared service's, tested there; here the
// service records what it is handed. Fluent's menu and the library's form, panel and item hook are
// stand-ins (`__fixtures__/standIns.ts`), which these mocks take from a module that does not import
// the library.
jest.mock('@fluentui/react-components', () =>
  jest.requireActual('./__fixtures__/standIns').fluentWithMenuStandIn()
)
jest.mock('pp365-shared-library/lib/services/ExcelExportService', () => ({
  __esModule: true,
  default: { configure: jest.fn(), export: jest.fn() }
}))
jest.mock('pp365-shared-library', () => ({
  __esModule: true,
  ...jest.requireActual('pp365-shared-library'),
  ...jest.requireActual('./__fixtures__/standIns').sharedLibraryStandIns()
}))

import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import strings from 'PortfolioWebPartsStrings'
import { EditableSPField, format } from 'pp365-shared-library'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { PROCESSING_FORM_FIELDS, REGISTRATION_FIELDS } from './ideaFlow'
import {
  adapter,
  COLUMNS,
  PAIR,
  processorAdapter,
  renderModule,
  SCORED,
  STANDARD,
  USER
} from './__fixtures__/ideaModule'
import { form, itemActions, projectDataActions, resetModuleTest } from './__fixtures__/standIns'

/**
 * What the user does to an idea in the module: registering it with the receipt (D38), editing it
 * (D19, D37), deleting it, the recommendation and the decision in their dialog (D3), its project
 * data in the shared form (D39), and opening the scoring drawer (R5); each told in a toast and
 * counted once for usage statistics. The module's views are in `IdeaModule.test.tsx`.
 */
describe('IdeaModule, actions', () => {
  beforeEach(() => {
    resetModuleTest()
    startTestTelemetry()
  })

  it('registers an idea from the start page in the shared form, with the user as its reporter, and shows the receipt in the panel (D38, D88)', async () => {
    const { dataAdapter } = renderModule()
    fireEvent.click(await screen.findByRole('button', { name: strings.Idea.RegisterIdeaText }))
    const dialog = screen.getByRole('dialog', { name: strings.Idea.NewIdeaTitle })
    // The registration's fields, those the content type requires marked.
    expect(
      within(within(dialog).getByRole('list', { name: 'Felt' }))
        .getAllByRole('listitem')
        .map((field) => field.textContent)
    ).toEqual(
      REGISTRATION_FIELDS.map((name) =>
        ['Title', 'GtIdeaBackground'].includes(name) ? `${name} *` : name
      )
    )
    // The user is there as the reporter when the form opens, as the panel's person field reads it.
    const reporterField = new EditableSPField({
      InternalName: 'GtIdeaReporter',
      TypeAsString: 'User'
    } as any)
    expect(reporterField.setValue(form.fieldValues).getParsedValue()).toEqual([
      expect.objectContaining({ key: 7, text: USER.displayName, secondaryText: USER.email })
    ])
    itemActions.addItem.mockResolvedValueOnce(9)
    form.properties = { Title: 'Ladestasjoner' }
    fireEvent.click(within(dialog).getByRole('button', { name: strings.Idea.RegisterText }))
    expect(itemActions.addItem).toHaveBeenCalledWith({
      GtIdeaReporterId: 7,
      Title: 'Ladestasjoner'
    })
    // The new idea is read again once it is added.
    await waitFor(() => expect(dataAdapter.getIdea).toHaveBeenCalledWith(STANDARD, 9, COLUMNS))
    const receipt = await screen.findByRole('dialog', { name: strings.Idea.ReceiptTitle })
    expect(
      within(receipt).getByText(format(strings.Idea.ReceiptText, 'Ladestasjoner'))
    ).toBeInTheDocument()
    // The start page counts the new idea without a reload.
    expect(screen.getByRole('link', { name: 'Mine ideer 2 ideer' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: strings.Idea.NewIdeaTitle })).toBeNull()
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart idea.registered': 1 })
    fireEvent.click(within(receipt).getByRole('button', { name: strings.Idea.ShowIdeaText }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Ladestasjoner' })
    ).toBeInTheDocument()
    expect(window.location.hash).toBe('#view=mine&ideaId=9')
  })

  it('registers an idea from the overview, gives the button the focus back, and opens the idea with the overview kept behind it (D101)', async () => {
    window.location.hash = '#view=all'
    renderModule()
    await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
    const register = screen.getByText(strings.Idea.RegisterIdeaText).closest('button')
    fireEvent.click(register)
    fireEvent.click(screen.getByText('Avbryt'))
    await waitFor(() => expect(register).toHaveFocus())

    fireEvent.click(register)
    itemActions.addItem.mockResolvedValueOnce(9)
    form.properties = { Title: 'Ladestasjoner' }
    fireEvent.click(screen.getByText(strings.Idea.RegisterText))
    const receipt = await screen.findByRole('dialog', { name: strings.Idea.ReceiptTitle })
    fireEvent.click(within(receipt).getByText(strings.Idea.ShowIdeaText))
    await screen.findByText('Ladestasjoner', { selector: 'h2' })
    expect(window.location.hash).toBe('#view=all&ideaId=9')
    // «Tilbake» leads to the overview the idea was registered from.
    expect(
      screen.getByTitle(format(strings.Idea.BackToViewText, strings.Idea.ViewAllTitle))
    ).toBeInTheDocument()
  })

  it('opens the form again from the receipt, and says so in the form when a registration fails', async () => {
    renderModule()
    fireEvent.click(await screen.findByRole('button', { name: strings.Idea.RegisterIdeaText }))
    itemActions.addItem.mockResolvedValueOnce(9)
    form.properties = { Title: 'Ladestasjoner' }
    fireEvent.click(screen.getByRole('button', { name: strings.Idea.RegisterText }))
    const receipt = await screen.findByRole('dialog', { name: strings.Idea.ReceiptTitle })
    fireEvent.click(within(receipt).getByRole('button', { name: strings.Idea.RegisterAnotherText }))
    const dialog = screen.getByRole('dialog', { name: strings.Idea.NewIdeaTitle })
    expect(screen.queryByRole('dialog', { name: strings.Idea.ReceiptTitle })).toBeNull()
    itemActions.addItem.mockRejectedValueOnce(new Error('Feil i listen'))
    fireEvent.click(within(dialog).getByRole('button', { name: strings.Idea.RegisterText }))
    expect(await within(dialog).findByText(strings.Idea.RegisterFailedText)).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: strings.Idea.ReceiptTitle })).toBeNull()
    // The registration that failed is not counted.
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart idea.registered': 1 })
  })

  it('lets whoever registered an idea edit it until it is recommended, its registration only (D19)', async () => {
    window.location.hash = '#ideaId=1'
    const { dataAdapter } = renderModule()
    await screen.findByRole('heading', { level: 2, name: 'Sykkelparkering' })
    // The menu holds «Slett» only, a processor's (D110).
    expect(screen.queryByRole('button', { name: strings.Idea.MoreActionsText })).toBeNull()
    // The flow's steps are the processors'.
    expect(screen.queryByText(strings.Idea.SetRecommendationText)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: strings.Idea.EditIdeaText }))
    const dialog = screen.getByRole('dialog', { name: strings.Idea.EditIdeaTitle })
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(REGISTRATION_FIELDS.length)
    form.properties = { Title: 'Sykkelhotell' }
    fireEvent.click(within(dialog).getByRole('button', { name: 'Lagre' }))
    expect(itemActions.updateItem).toHaveBeenCalledWith(1, { Title: 'Sykkelhotell' })
    await waitFor(() => expect(dataAdapter.getIdea).toHaveBeenCalledWith(STANDARD, 1, COLUMNS))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Sykkelhotell' })
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: strings.Idea.EditIdeaTitle })).toBeNull()
    // The toast's title: Fluent's live region may hold the same text, for screen readers.
    expect(
      await screen.findByText(strings.Idea.IdeaSavedTitle, { selector: '.fui-ToastTitle' })
    ).toBeInTheDocument()
  })

  it('gives no edit to a user who is no processor once the idea is recommended (D19)', async () => {
    window.location.hash = '#ideaId=2'
    renderModule()
    await screen.findByRole('heading', { level: 2, name: 'Solceller på taket' })
    expect(screen.queryByRole('button', { name: strings.Idea.EditIdeaText })).toBeNull()
    expect(screen.queryByRole('button', { name: strings.Idea.MoreActionsText })).toBeNull()
    expect(screen.queryByText(strings.Idea.SetDecisionText)).toBeNull()
  })

  it('lets a processor edit the processing too, and delete an idea after the library has asked (D19, D37)', async () => {
    // Text and label queries: a role query works out the whole page's accessibility tree, seconds
    // a call in a tree this large on a loaded runner (pp365-testing).
    window.location.hash = '#view=all&ideaId=2'
    renderModule({ dataAdapter: processorAdapter() })
    await screen.findByText('Solceller på taket', { selector: 'h2' })
    fireEvent.click(screen.getByText(strings.Idea.EditIdeaText).closest('button'))
    const dialog = screen.getByLabelText(strings.Idea.EditIdeaTitle)
    expect(dialog.querySelectorAll('li')).toHaveLength(
      REGISTRATION_FIELDS.length + PROCESSING_FORM_FIELDS.length
    )
    fireEvent.click(within(dialog).getByText('Avbryt'))
    itemActions.deleteItems.mockResolvedValueOnce([2])
    expect(screen.queryByText(strings.Idea.DeleteIdeaText)).toBeNull()
    const more = screen.getByLabelText(strings.Idea.MoreActionsText)
    fireEvent.click(more)
    expect(more).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByText(strings.Idea.DeleteIdeaText))
    expect(screen.queryByText(strings.Idea.DeleteIdeaText)).toBeNull()
    expect(itemActions.deleteItems).toHaveBeenCalledWith([expect.objectContaining({ Id: 2 })])
    const grid = await screen.findByLabelText(strings.Idea.ViewAllTitle, {
      selector: '[role=grid]'
    })
    expect(within(grid).queryByText('Solceller på taket')).toBeNull()
    expect(within(grid).getByText('Grønt tak')).toBeInTheDocument()
    expect(window.location.hash).toBe('#view=all')
  })

  it('lets a processor set the recommendation in its dialog, with a required comment; tells a save that fails in the dialog, and counts the one that goes through (D3)', async () => {
    // Text and label queries, as above: a role query is slow in a tree this large.
    window.location.hash = '#view=all&ideaId=1'
    renderModule({ dataAdapter: processorAdapter() })
    await screen.findByText('Sykkelparkering', { selector: 'h2' })
    fireEvent.click(screen.getByText(strings.Idea.SetRecommendationText).closest('button'))
    const dialog = (
      await screen.findByText(strings.Idea.SetRecommendationText, { selector: 'h2' })
    ).closest<HTMLElement>('[role=dialog]')
    expect(
      within(dialog).getByText(format(strings.Idea.RecommendationDialogIntro, 'Sykkelparkering'))
    ).toBeInTheDocument()
    // The process's own choices; the score is the decision's.
    expect(within(dialog).getByLabelText('Godkjenn')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Vurder')).toBeInTheDocument()
    expect(within(dialog).queryByText(strings.Idea.NotFullyScoredText)).toBeNull()
    const save = within(dialog).getByText(strings.SaveButtonLabel).closest('button')
    fireEvent.click(within(dialog).getByLabelText('Godkjenn'))
    expect(save).toBeDisabled()
    fireEvent.change(within(dialog).getByLabelText('Kommentar til anbefaling', { exact: false }), {
      target: { value: ' Godt forslag ' }
    })
    expect(save).toBeEnabled()
    itemActions.updateItem.mockRejectedValueOnce(new Error('Feil i listen'))
    fireEvent.click(save)
    expect(
      await within(dialog).findByText(strings.Idea.RecommendationFailedText)
    ).toBeInTheDocument()
    expect(countedTelemetry().usage).toEqual({})
    fireEvent.click(save)
    await waitFor(() =>
      expect(screen.queryByText(strings.Idea.SetRecommendationText, { selector: 'h2' })).toBeNull()
    )
    expect(itemActions.updateItem).toHaveBeenLastCalledWith(1, {
      GtIdeaRecommendation: 'Anbefalt',
      GtIdeaRecommendationComment: 'Godt forslag'
    })
    expect(
      await screen.findByText(strings.Idea.RecommendationSavedTitle, {
        selector: '.fui-ToastTitle'
      })
    ).toBeInTheDocument()
    // In processing now: the next step is the decision.
    expect(screen.queryByText(strings.Idea.SetRecommendationText)).toBeNull()
    expect(screen.getByText(strings.Idea.SetDecisionText)).toBeInTheDocument()
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart idea.recommended approve': 1 })
  })

  it('shows the score and the priority in the decision, warns when the idea is not fully scored, and saves nothing when cancelled (D3, D12)', async () => {
    window.location.hash = '#view=all&ideaId=2'
    renderModule({ dataAdapter: processorAdapter() })
    await screen.findByText('Solceller på taket', { selector: 'h2' })
    // Not scored yet: the section says so, and the processor can score it (R5).
    expect(screen.getByText(strings.Idea.NotScoredText)).toBeInTheDocument()
    expect(screen.getByText(strings.Idea.ScoreIdeaText)).toBeInTheDocument()
    const open = screen.getByText(strings.Idea.SetDecisionText).closest('button')
    fireEvent.click(open)
    let dialog = (
      await screen.findByText(strings.Idea.SetDecisionText, { selector: 'h2' })
    ).closest<HTMLElement>('[role=dialog]')
    fireEvent.click(within(dialog).getByText(strings.CancelButtonLabel))
    await waitFor(() =>
      expect(screen.queryByText(strings.Idea.SetDecisionText, { selector: 'h2' })).toBeNull()
    )
    fireEvent.click(open)
    dialog = (
      await screen.findByText(strings.Idea.SetDecisionText, { selector: 'h2' })
    ).closest<HTMLElement>('[role=dialog]')
    // Not scored: neither a score nor a priority, and a warning that does not stop the decision.
    expect(within(dialog).getAllByText(strings.NotSet)).toHaveLength(2)
    expect(within(dialog).getByText(strings.Idea.NotFullyScoredText)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByLabelText('Vurder'))
    fireEvent.change(within(dialog).getByLabelText('Kommentar til beslutning', { exact: false }), {
      target: { value: 'Venter på budsjettet' }
    })
    fireEvent.click(within(dialog).getByText(strings.SaveButtonLabel).closest('button'))
    expect(
      await screen.findByText(strings.Idea.DecisionSavedTitle, { selector: '.fui-ToastTitle' })
    ).toBeInTheDocument()
    expect(itemActions.updateItem).toHaveBeenCalledTimes(1)
    expect(itemActions.updateItem).toHaveBeenCalledWith(2, {
      GtIdeaDecision: 'Til vurdering',
      GtIdeaDecisionComment: 'Venter på budsjettet'
    })
    // Still under consideration, so the decision stays to be taken.
    expect(screen.getByText(strings.Idea.SetDecisionText)).toBeInTheDocument()
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart idea.decided consider': 1 })
  })

  it("creates an approved idea's project data and opens it in the form, links on the next try a row made but not linked, and saves the form (D39)", async () => {
    window.location.hash = '#view=all&ideaId=3'
    const { dataAdapter } = renderModule({ dataAdapter: processorAdapter() })
    await screen.findByText('Grønt tak', { selector: 'h2' })
    expect(screen.queryByText(strings.Idea.SetDecisionText)).toBeNull()
    projectDataActions.addItem.mockResolvedValueOnce(21)
    itemActions.updateItem.mockRejectedValueOnce(new Error('Feil i listen'))
    fireEvent.click(screen.getByText(strings.Idea.CreateProjectDataText).closest('button'))
    expect(
      await screen.findByText(strings.Idea.ProjectDataCreateFailedTitle, {
        selector: '.fui-ToastTitle'
      })
    ).toBeInTheDocument()
    expect(projectDataActions.addItem).toHaveBeenCalledWith({
      Title: 'Grønt tak',
      GtProjectFinanceName: 'Grønt tak'
    })
    expect(countedTelemetry().usage).toEqual({})
    // The button stays focusable while it works, marked disabled for screen readers.
    await waitFor(() =>
      expect(
        screen.getByText(strings.Idea.CreateProjectDataText).closest('button')
      ).not.toHaveAttribute('aria-disabled', 'true')
    )
    fireEvent.click(screen.getByText(strings.Idea.CreateProjectDataText).closest('button'))
    const panel = await screen.findByLabelText(
      format(strings.Idea.ProjectDataFormTitle, 'Grønt tak')
    )
    // The row made on the first try is linked, not made again.
    expect(projectDataActions.addItem).toHaveBeenCalledTimes(1)
    expect(itemActions.updateItem).toHaveBeenLastCalledWith(3, { GtIdeaProjectDataId: 21 })
    expect(dataAdapter.getProjectData).toHaveBeenCalledWith(21)
    expect(Array.from(panel.querySelectorAll('li')).map((field) => field.textContent)).toEqual([
      'Title',
      'GtProjectOwner'
    ])
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart idea.projectDataCreated': 1 })
    form.properties = { GtProjectFinanceName: 'Grønne tak' }
    fireEvent.click(within(panel).getByText('Lagre'))
    await waitFor(() =>
      expect(projectDataActions.updateItem).toHaveBeenCalledWith(21, {
        GtProjectFinanceName: 'Grønne tak'
      })
    )
    expect(
      await screen.findByText(strings.Idea.ProjectDataSavedTitle, { selector: '.fui-ToastTitle' })
    ).toBeInTheDocument()
    expect(
      screen.queryByLabelText(format(strings.Idea.ProjectDataFormTitle, 'Grønt tak'))
    ).toBeNull()
    // Linked now: the idea's project data is edited, not created.
    expect(screen.queryByText(strings.Idea.CreateProjectDataText)).toBeNull()
    expect(screen.getByText(strings.Idea.EditProjectDataText)).toBeInTheDocument()
  })

  it("shows the score and the priority in the overview, and opens the scoring drawer from a row's score for a processor, from the idea's own scoring (R5)", async () => {
    // Plain DOM queries in the drawer: its radio groups' labels made the label queries of this
    // large file compile selectors for so many ids that the coverage data outgrew a string.
    window.location.hash = '#view=all'
    renderModule({ dataAdapter: processorAdapter() })
    const grid = await screen.findByLabelText(strings.Idea.ViewAllTitle, {
      selector: '[role=grid]'
    })
    const row = within(grid).getByText('Grønt tak').closest<HTMLElement>('[role=row]')
    expect(within(row).getByText('Bør ha')).toBeInTheDocument()
    fireEvent.click(within(row).getByText('19').closest('button'))
    const title = format(strings.Idea.ScoringPanelTitle, 'Grønt tak')
    const panel = await waitFor(() => {
      const element = document.querySelector<HTMLElement>(`[role=dialog][aria-label="${title}"]`)
      expect(element).not.toBeNull()
      return element
    })
    const chosen = Array.from(panel.querySelectorAll<HTMLInputElement>('input[type=radio]'))
      .filter((radio) => radio.checked)
      .map((radio) => radio.value)
    expect(chosen).toEqual(Object.values(SCORED))
    fireEvent.click(within(panel).getByText(strings.CancelButtonLabel))
    expect(document.querySelector(`[role=dialog][aria-label="${title}"]`)).toBeNull()
    expect(itemActions.updateItem).not.toHaveBeenCalled()
  })

  it('gives a site administrator the settings from the start page, and from the message of a process whose list cannot be read (R1, D16, D43)', async () => {
    const { unmount } = renderModule({ isSiteAdmin: true })
    const link = (await screen.findByText(strings.Idea.SettingsText)).closest('a')
    fireEvent.click(link)
    const heading = await screen.findByText(format(strings.Idea.SettingsTitle, 'Standard'))
    expect(window.location.hash).toBe('#view=settings')
    // The focus goes to the settings as they open, and back to the link as they close (WCAG 2.4.3).
    await waitFor(() => expect(heading).toHaveFocus())
    fireEvent.click(screen.getByText(strings.Idea.BackToStartText))
    await waitFor(() =>
      expect(screen.getByText(strings.Idea.SettingsText).closest('a')).toHaveFocus()
    )
    unmount()
    window.location.hash = ''
    const error = Object.assign(new Error("List 'Ideer' does not exist"), { status: 404 })
    renderModule({
      isSiteAdmin: true,
      dataAdapter: adapter({ getIdeaProcessData: jest.fn(() => Promise.reject(error)) })
    })
    expect(await screen.findByText(strings.Idea.ProcessListErrorTitle)).toBeInTheDocument()
    fireEvent.click(screen.getByText(strings.Idea.SettingsText).closest('button'))
    expect(
      await screen.findByText(format(strings.Idea.SettingsTitle, 'Standard'))
    ).toBeInTheDocument()
  })

  it('gives no settings of a process not moved yet, whose row is for the move', async () => {
    window.location.hash = '#view=settings'
    renderModule({
      isSiteAdmin: true,
      dataAdapter: adapter({ getIdeaProcesses: jest.fn(() => Promise.resolve([PAIR])) })
    })
    expect(await screen.findByText(strings.Idea.NotMovedTitle)).toBeInTheDocument()
    expect(screen.queryByText(format(strings.Idea.SettingsTitle, PAIR.title))).toBeNull()
  })

  it('gives no settings to a user who is no site administrator, not even from the address', async () => {
    window.location.hash = '#view=settings'
    renderModule()
    // The address's settings show «Alle ideer» instead.
    expect(
      await screen.findByLabelText(strings.Idea.ViewAllTitle, { selector: '[role=grid]' })
    ).toBeInTheDocument()
    expect(screen.queryByText(strings.Idea.SettingsText)).toBeNull()
  })
})
