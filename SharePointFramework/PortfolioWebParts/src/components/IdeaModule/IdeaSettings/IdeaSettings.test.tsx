// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The panel is the library's, tested there: here a stand-in that
// names itself and shows its body and footer while open.
jest.mock('pp365-shared-library', () => {
  const React = jest.requireActual('react')
  return {
    __esModule: true,
    ...jest.requireActual('pp365-shared-library'),
    BasePanel: (props: any) =>
      props.open
        ? React.createElement(
            'div',
            { role: 'dialog', 'aria-label': props.headerText },
            props.children,
            props.footer
          )
        : null
  }
})

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { IdeaConfigurationModel } from 'models'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { errorCodeFrom, TelemetryProvider } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import * as React from 'react'
import { IdeaModuleContext, IIdeaModuleContext } from '../context'
import { DATA_RELOAD, PROCESS_SAVED } from '../reducer'
import { getListCheckLines } from './useIdeaSettings'
import { IdeaSettings } from './IdeaSettings'

/**
 * A process's settings (R1, D16, D43) and the check of its list (D42), under the module's context
 * as a stand-in. Fields are found by their labels and values in plain DOM queries.
 */
const STANDARD = new IdeaConfigurationModel({
  Id: 1,
  Title: 'Standard',
  GtIdeaRegistrationList: 'Ideer',
  GtDescription: JSON.stringify({
    registration: 'Anbefal ideen.',
    processing: 'Bestem ideen.',
    startIntro: 'Våre ideer.'
  }),
  GtIdeaRegistrationChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Godkjent for detaljering av idé' },
    consideration: { choice: 'Vurder', recommendation: 'Under vurdering' }
  }),
  GtIdeaProcessingChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Godkjent for konseptutredning' }
  })
} as any)

/** The list's two fields whose choices the steps write. */
const FIELDS: any[] = [
  {
    internalName: 'GtIdeaRecommendation',
    choices: ['Godkjent for detaljering av idé', 'Under vurdering', 'Avvist']
  },
  {
    internalName: 'GtIdeaDecision',
    choices: ['Godkjent og synkronisert', 'Godkjent for konseptutredning', 'Avvist']
  }
]

/** A list as the template makes «Ideer». */
const RIGHT = {
  exists: true,
  hasContentType: true,
  missingFields: [],
  editsOwnOnly: true,
  hasProcessorsLevel: true
}

const adapter = {
  checkIdeaList: jest.fn(),
  saveIdeaProcess: jest.fn(),
  addIdeaProcess: jest.fn()
}
const dispatch = jest.fn()
const notify = jest.fn()
const navigate = jest.fn()

/**
 * Renders the settings of «Standard» under the module's context and usage statistics, and waits
 * for the check of its list that they run as they open.
 *
 * @param processes The hub's processes
 * @param processData What was read of each
 */
async function renderSettings(
  processes: IdeaConfigurationModel[] = [STANDARD],
  processData: Record<number, any> = {}
) {
  const context = {
    props: { dataAdapter: adapter, ideaConfigurationList: 'Idékonfigurasjon' },
    state: { processes, processData },
    hrefFor: (target: any) => `#process=${target.processId}&view=${target.view}`,
    process: STANDARD,
    list: { listItems: [], listColumns: [], fields: FIELDS },
    dispatch,
    notify,
    navigate
  } as unknown as IIdeaModuleContext
  const result = render(
    <TelemetryProvider component='IdeaModuleWebPart'>
      <IdeaModuleContext.Provider value={context}>
        <IdeaSettings />
      </IdeaModuleContext.Provider>
    </TelemetryProvider>
  )
  await waitFor(() => expect(screen.queryByText(strings.Idea.ListCheckRunningText)).toBeNull())
  return result
}

/**
 * A field's control, by its whole label, a required field's mark left out: «Liste» is in «Verdi i
 * listen» too.
 *
 * @param label The field's label
 * @param container Where to look
 */
const control = <T extends HTMLElement>(label: string, container: HTMLElement = document.body) =>
  within(container).getByLabelText((content) => content.replace(/\s*\*$/, '') === label) as T

/**
 * Types into a field.
 *
 * @param element The field's control
 * @param value What to type
 */
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } })

describe('IdeaSettings', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    window.history.replaceState(null, '', '/')
    adapter.checkIdeaList.mockResolvedValue(RIGHT)
    adapter.saveIdeaProcess.mockResolvedValue(undefined)
    startTestTelemetry()
  })

  it("shows the process's name and list, the start page's texts with the module's own in their place, and each step's text and choices, their values among the field's (D43)", async () => {
    await renderSettings()
    expect(
      screen.queryByLabelText(strings.Idea.OtherProcessesLabel, { selector: 'nav' })
    ).toBeNull()
    // The heading takes the focus from the link or button that opened the settings, which is gone.
    const title = screen.getByText(format(strings.Idea.SettingsTitle, 'Standard'))
    await waitFor(() => expect(title).toHaveFocus())
    expect(control<HTMLInputElement>(strings.Idea.ProcessNameLabel).value).toBe('Standard')
    expect(control<HTMLInputElement>(strings.Idea.ProcessListLabel).value).toBe('Ideer')
    const heading = control<HTMLInputElement>(strings.Idea.StartHeadingLabel)
    expect([heading.value, heading.placeholder]).toEqual(['', strings.Idea.StartPageHeading])
    expect(control<HTMLTextAreaElement>(strings.Idea.StartIntroLabel).value).toBe('Våre ideer.')
    const legends = Array.from(document.querySelectorAll('legend')).map(
      (legend) => legend.textContent
    )
    expect(legends).toEqual([
      strings.Idea.ChoiceApproveLegend,
      strings.Idea.ChoiceConsiderationLegend,
      strings.Idea.ChoiceApproveLegend
    ])
    const selects = Array.from(document.querySelectorAll('select'))
    expect(selects.map((select) => select.value)).toEqual([
      'Godkjent for detaljering av idé',
      'Under vurdering',
      'Godkjent for konseptutredning'
    ])
    expect(Array.from(selects[2].options).map((option) => option.value)).toEqual(FIELDS[1].choices)
    await waitFor(() => expect(adapter.checkIdeaList).toHaveBeenCalledWith('Ideer'))
  })

  it('checks the list when the settings open, tells each problem, and checks the list title written on request (D42)', async () => {
    adapter.checkIdeaList.mockResolvedValueOnce({
      exists: true,
      hasContentType: false,
      missingFields: ['GtIdeaScore', 'GtIdeaPriority'],
      editsOwnOnly: false,
      hasProcessorsLevel: false
    })
    await renderSettings()
    // The part says what the check looks at, and that it changes nothing.
    expect(screen.getByText(strings.Idea.ListCheckDescription)).toBeInTheDocument()
    expect(await screen.findByText(strings.Idea.ListCheckContentTypeText)).toBeInTheDocument()
    expect(
      screen.getByText(format(strings.Idea.ListCheckFieldsText, 'GtIdeaScore, GtIdeaPriority'))
    ).toBeInTheDocument()
    expect(screen.getByText(strings.Idea.ListCheckEditOwnText)).toBeInTheDocument()
    expect(screen.getByText(strings.Idea.ListCheckProcessorsText)).toBeInTheDocument()
    type(control(strings.Idea.ProcessListLabel), ' Nye ideer ')
    fireEvent.click(screen.getByText(strings.Idea.ListCheckAgainText))
    expect(await screen.findByText(strings.Idea.ListCheckOkText)).toBeInTheDocument()
    expect(adapter.checkIdeaList).toHaveBeenLastCalledWith('Nye ideer')
  })

  it('tells a list that does not exist, and a check that fails, counting the failure once', async () => {
    adapter.checkIdeaList.mockResolvedValueOnce({ exists: false })
    await renderSettings()
    expect(
      await screen.findByText(format(strings.Idea.ListCheckMissingText, 'Ideer'))
    ).toBeInTheDocument()
    const error = Object.assign(new Error('Tjenesten svarer ikke'), { status: 503 })
    adapter.checkIdeaList.mockRejectedValueOnce(error)
    fireEvent.click(screen.getByText(strings.Idea.ListCheckAgainText))
    expect(await screen.findByText(strings.Idea.ListCheckFailedText)).toBeInTheDocument()
    expect(countedTelemetry().errors).toEqual({
      [`IdeaModuleWebPart ${errorCodeFrom(error)} 503`]: 1
    })
  })

  it('tells a part of the check it could not read', () => {
    expect(getListCheckLines({ ...RIGHT, hasProcessorsLevel: undefined }, 'Ideer')).toEqual([
      { ok: false, text: strings.Idea.ListCheckUnknownText }
    ])
    expect(getListCheckLines(undefined, 'Ideer')).toEqual([])
  })

  it('saves the texts in place and keeps the process in the module; another list reads the processes again (D43)', async () => {
    await renderSettings()
    type(control(strings.Idea.StartHeadingLabel), 'Velkommen')
    fireEvent.click(screen.getByText(strings.SaveButtonLabel))
    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith('success', strings.Idea.SettingsSavedTitle)
    )
    const [listName, id, item] = adapter.saveIdeaProcess.mock.calls[0]
    expect([listName, id, item.Title, item.GtIdeaRegistrationList]).toEqual([
      'Idékonfigurasjon',
      1,
      'Standard',
      'Ideer'
    ])
    expect(JSON.parse(item.GtDescription).startHeading).toBe('Velkommen')
    const [saved] = dispatch.mock.calls.find(([action]) => action.type === PROCESS_SAVED.type)
    expect(saved.payload.description.startHeading).toBe('Velkommen')
    expect(dispatch).not.toHaveBeenCalledWith(DATA_RELOAD())
    type(control(strings.Idea.ProcessListLabel), 'Nye ideer')
    fireEvent.click(screen.getByText(strings.SaveButtonLabel))
    await waitFor(() => expect(dispatch).toHaveBeenCalledWith(DATA_RELOAD()))
  })

  it("changes a choice's text and value, and requires a name and a list; a save that fails is told and counted", async () => {
    await renderSettings()
    const [recommendationText] = Array.from(document.querySelectorAll('fieldset')).map(
      (fieldset) =>
        within(fieldset).getByLabelText(strings.Idea.ChoiceTextLabel) as HTMLInputElement
    )
    type(recommendationText, 'Anbefal')
    fireEvent.change(document.querySelectorAll('select')[0], { target: { value: 'Avvist' } })
    const name = control(strings.Idea.ProcessNameLabel)
    type(name, '  ')
    expect(screen.getByText(strings.Idea.ProcessNameRequiredText)).toBeInTheDocument()
    const save = screen.getByText(strings.SaveButtonLabel).closest('button')
    expect(save).toHaveAttribute('aria-disabled', 'true')
    type(name, 'Standard')
    // A list without a title is neither saved nor checked.
    const listTitle = control(strings.Idea.ProcessListLabel)
    type(listTitle, '')
    expect(screen.getByText(strings.Idea.ProcessListRequiredText)).toBeInTheDocument()
    expect(screen.getByText(strings.Idea.ListCheckAgainText).closest('button')).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    expect(save).toHaveAttribute('aria-disabled', 'true')
    type(listTitle, 'Ideer')
    const error = Object.assign(new Error('Ingen tilgang'), { status: 403 })
    adapter.saveIdeaProcess.mockRejectedValueOnce(error)
    fireEvent.click(save)
    expect(await screen.findByText(strings.Idea.SettingsSaveFailedText)).toBeInTheDocument()
    const [, , item] = adapter.saveIdeaProcess.mock.calls[0]
    expect(JSON.parse(item.GtIdeaRegistrationChoices).approve).toEqual({
      choice: 'Anbefal',
      recommendation: 'Avvist'
    })
    expect(countedTelemetry().errors).toEqual({
      [`IdeaModuleWebPart ${errorCodeFrom(error)} 403`]: 1
    })
    expect(notify).not.toHaveBeenCalled()
  })

  it('adds a process made from this one, with its own name and list, and opens its settings (D43)', async () => {
    await renderSettings()
    fireEvent.click(screen.getByText(strings.Idea.NewProcessText))
    const panel = screen.getByLabelText(strings.Idea.NewProcessText, { selector: '[role=dialog]' })
    expect(
      within(panel).getByText(format(strings.Idea.NewProcessIntro, 'Standard'))
    ).toBeInTheDocument()
    const add = within(panel).getByText(strings.Idea.AddProcessText).closest('button')
    expect(add).toHaveAttribute('aria-disabled', 'true')
    type(control(strings.Idea.ProcessNameLabel, panel), 'Digitalisering')
    type(control(strings.Idea.ProcessListLabel, panel), 'Digitaliseringsideer')
    adapter.addIdeaProcess.mockRejectedValueOnce(new Error('Feil i listen'))
    fireEvent.click(add)
    expect(await within(panel).findByText(strings.Idea.ProcessAddFailedText)).toBeInTheDocument()
    adapter.addIdeaProcess.mockResolvedValueOnce(7)
    fireEvent.click(add)
    await waitFor(() => expect(dispatch).toHaveBeenCalledWith(DATA_RELOAD()))
    const [listName, item] = adapter.addIdeaProcess.mock.calls[1]
    expect([listName, item.Title, item.GtIdeaRegistrationList]).toEqual([
      'Idékonfigurasjon',
      'Digitalisering',
      'Digitaliseringsideer'
    ])
    expect(JSON.parse(item.GtIdeaRegistrationChoices).approve.choice).toBe('Godkjenn')
    expect(window.location.hash).toBe('#process=7&view=settings')
    expect(notify).toHaveBeenCalledWith('success', strings.Idea.ProcessAddedTitle)
    expect(
      screen.queryByLabelText(strings.Idea.NewProcessText, { selector: '[role=dialog]' })
    ).toBeNull()
  })

  it("links to the other processes' settings, one whose list cannot be read marked, as it shows nowhere else (D43)", async () => {
    const added = new IdeaConfigurationModel({
      Id: 7,
      Title: 'S9 Testprosess',
      GtIdeaRegistrationList: 'S9 Finnes ikke'
    } as any)
    const pair = new IdeaConfigurationModel({
      Id: 2,
      Title: 'Gammel prosess',
      GtIdeaRegistrationList: 'Idéregistrering',
      GtIdeaProcessingList: 'Idébehandling'
    } as any)
    const { container } = await renderSettings([STANDARD, pair, added], { 7: { failed: true } })
    const nav = screen.getByLabelText(strings.Idea.OtherProcessesLabel, { selector: 'nav' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      [format(strings.Idea.ProcessUnreadableLink, 'S9 Testprosess'), '#process=7&view=settings']
    ])
    fireEvent.click(links[0])
    expect(navigate).toHaveBeenCalledWith({ processId: 7, view: 'settings' })
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('goes back to the start page', async () => {
    await renderSettings()
    fireEvent.click(screen.getByText(strings.Idea.BackToStartText))
    expect(navigate).toHaveBeenCalledWith({ processId: 1 })
  })
})
