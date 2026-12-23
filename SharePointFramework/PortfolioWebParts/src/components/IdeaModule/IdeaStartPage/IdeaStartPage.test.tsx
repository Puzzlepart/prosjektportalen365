// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The stand-ins come from a module that does not import the
// library: its form, panel and item hook, and a native select for Fluent's dropdown.
jest.mock('@fluentui/react-components', () =>
  jest.requireActual('../__fixtures__/standIns').fluentWithDropdownStandIn()
)
jest.mock('pp365-shared-library', () => ({
  __esModule: true,
  ...jest.requireActual('pp365-shared-library'),
  ...jest.requireActual('../__fixtures__/standIns').sharedLibraryStandIns()
}))

import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { errorCodeFrom, errorHttpStatusFrom } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import {
  adapter,
  LEGACY_LISTS,
  LIST,
  OTHER,
  PAIR,
  processorAdapter,
  renderModule,
  STANDARD,
  storedChoices
} from '../__fixtures__/ideaModule'
import { resetModuleTest } from '../__fixtures__/standIns'

/**
 * The idea module's start page, in the module: the registration and the cards everyone has (D91),
 * the processors' queues (D34), the user's latest ideas (D92), and the dropdown of processes, on the
 * page and beside the message of a process not moved yet (D93).
 */
describe('IdeaStartPage', () => {
  beforeEach(() => {
    resetModuleTest()
    startTestTelemetry()
  })

  it('opens on the start page: a heading, a sentence, the registration, a card for each view everyone has, with its count and description, and the ideas of the user (D91, D92)', async () => {
    const { container } = renderModule()
    expect(
      await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    ).toBeInTheDocument()
    expect(screen.getByText(strings.Idea.StartPageIntro)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.Idea.RegisterIdeaText })).toBeInTheDocument()
    // A card shows its number alone, and says what it counts in its name.
    const mine = screen.getByRole('link', { name: 'Mine ideer 1 idé' })
    expect(mine).toHaveAccessibleDescription(strings.Idea.ViewMineDescription)
    expect(mine).toHaveTextContent(
      `${strings.Idea.ViewMineTitle}1${strings.Idea.ViewMineDescription}`
    )
    expect(screen.getByRole('link', { name: 'Alle ideer 3 ideer' })).toHaveAccessibleDescription(
      strings.Idea.ViewAllDescription
    )
    // The user's own ideas, by title, phase and when they were changed.
    const latest = screen.getByRole('grid', { name: strings.Idea.LatestIdeasHeading })
    expect(
      within(latest)
        .getAllByRole('row')
        .map((row) => row.textContent)
    ).toEqual([
      `Tittel${strings.Idea.GroupByPhase}Endret`,
      `Sykkelparkering${strings.Idea.RegistrationPhaseTitle}2026-12-04`
    ])
    // No menu, no process to pick, and no queue for a user who is no processor (D34).
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByText(strings.Idea.QueuesHeading)).toBeNull()
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('gives a processor the four queues, each with its count (D34)', async () => {
    const { container } = renderModule({ dataAdapter: processorAdapter() })
    await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    const queues = within(
      screen.getByRole('list', { name: strings.Idea.QueuesHeading })
    ).getAllByRole('link')
    expect(queues.map((queue) => queue.getAttribute('href'))).toEqual([
      '#view=recommend',
      '#view=score',
      '#view=decide',
      '#view=projectData'
    ])
    for (const name of [
      'Til anbefaling 1 idé',
      'Til vurdering 1 idé',
      'Til beslutning 1 idé',
      'Klar for prosjektdata 1 idé'
    ]) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: 'Til anbefaling 1 idé' })).toHaveAccessibleDescription(
      strings.Idea.ViewRecommendDescription
    )
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('opens one of the latest ideas, and gives its link the focus back (D92, WCAG 2.4.3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderModule()
    await user.click(await screen.findByRole('link', { name: 'Sykkelparkering' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Sykkelparkering' })).toHaveFocus()
    expect(window.location.hash).toBe('#view=mine&ideaId=1')
    await user.click(
      within(screen.getByRole('navigation')).getByRole('link', { name: strings.Idea.StartNavText })
    )
    expect(await screen.findByRole('link', { name: 'Sykkelparkering' })).toHaveFocus()
  })

  it('leaves the latest ideas out for a user without ideas (D92)', async () => {
    const list = { ...LIST, listItems: LIST.listItems.slice(1) }
    renderModule({
      dataAdapter: adapter({ getIdeaProcessData: jest.fn(() => Promise.resolve(list)) })
    })
    expect(await screen.findByRole('link', { name: 'Mine ideer 0 ideer' })).toBeInTheDocument()
    expect(screen.queryByText(strings.Idea.LatestIdeasHeading)).toBeNull()
    expect(screen.queryByRole('separator')).toBeNull()
  })

  it('leaves the registration and the queues out, and counts it once, when the permission check fails', async () => {
    const error = Object.assign(new Error('Tilgang nektet'), { status: 403 })
    renderModule({
      dataAdapter: adapter({ getIdeaPermissions: jest.fn(() => Promise.reject(error)) })
    })
    await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    expect(screen.queryByText(strings.Idea.QueuesHeading)).toBeNull()
    expect(screen.queryByText(strings.Idea.RegisterIdeaText)).toBeNull()
    expect(countedTelemetry().errors).toEqual({
      [`IdeaModuleWebPart ${errorCodeFrom(error)} ${errorHttpStatusFrom(error)}`]: 1
    })
  })

  it('opens in the first of several processes, lets the user pick another in the dropdown, and remembers it on this device (D7, D93)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const dataAdapter = adapter({
      getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD, OTHER]))
    })
    const first = renderModule({ dataAdapter })
    const picker = await screen.findByRole('combobox', { name: strings.Idea.ProcessPickerLabel })
    expect(picker).toHaveDisplayValue('Standard')
    expect(screen.getByRole('link', { name: 'Alle ideer 3 ideer' })).toHaveAttribute(
      'href',
      '#process=1&view=all'
    )
    await user.selectOptions(picker, 'Digitalisering')
    expect(await screen.findByRole('link', { name: 'Alle ideer 1 idé' })).toHaveAttribute(
      'href',
      '#process=4&view=all'
    )
    expect(storedChoices()).toEqual({ processId: 4 })
    // The form says which process a new idea goes to, as nobody had to pick one first.
    fireEvent.click(screen.getByRole('button', { name: strings.Idea.RegisterIdeaText }))
    expect(
      screen.getByRole('dialog', {
        name: format(strings.Idea.NewIdeaInProcessTitle, 'Digitalisering')
      })
    ).toBeInTheDocument()
    first.unmount()
    window.location.hash = ''
    renderModule({ dataAdapter })
    expect(await screen.findByRole('link', { name: 'Alle ideer 1 idé' })).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveDisplayValue('Digitalisering')
  })

  it('shows a process not moved yet by links to its old lists in place of ideas, with the way to another process (D2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderModule({
      dataAdapter: adapter({ getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD, PAIR])) })
    })
    await user.selectOptions(await screen.findByRole('combobox'), 'Gammel prosess')
    expect(await screen.findByText(strings.Idea.NotMovedTitle)).toBeInTheDocument()
    expect(
      screen.getByText(format(strings.Idea.NotMovedText, 'Gammel prosess'))
    ).toBeInTheDocument()
    const links = within(
      screen.getByRole('list', { name: strings.Idea.NotMovedListsLabel })
    ).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(
      LEGACY_LISTS.map((list) => [list.title, list.url])
    )
    expect(screen.queryByText(strings.Idea.NotMovedAdminText)).toBeNull()
    // The message has the dropdown too, which keeps the focus as it takes the start page's place.
    const picker = screen.getByRole('combobox', { name: strings.Idea.ProcessPickerLabel })
    await waitFor(() => expect(picker).toHaveFocus())
    await user.selectOptions(picker, 'Standard')
    expect(
      await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    ).toBeInTheDocument()
  })
})
