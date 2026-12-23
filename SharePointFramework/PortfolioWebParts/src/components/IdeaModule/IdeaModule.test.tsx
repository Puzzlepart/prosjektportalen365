// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The library's form, panel and item hook are stand-ins
// (`__fixtures__/standIns.ts`), which this mock takes from a module that does not import the
// library.
jest.mock('pp365-shared-library', () => ({
  __esModule: true,
  ...jest.requireActual('pp365-shared-library'),
  ...jest.requireActual('./__fixtures__/standIns').sharedLibraryStandIns()
}))

import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { errorCodeFrom, errorHttpStatusFrom } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import {
  adapter,
  PAIR,
  pairNamed,
  processorAdapter,
  renderModule,
  STANDARD,
  storedChoices
} from './__fixtures__/ideaModule'
import { resetModuleTest } from './__fixtures__/standIns'

/**
 * The idea module web part: the menu of a view's ideas by phase; an idea's page; the address; what
 * the user chose on this device (D7, D15); and what it shows instead when a process is not moved,
 * its list cannot be read, or there is no process. What the user does to an idea is in
 * `IdeaModule.actions.test.tsx`, the start page in `IdeaStartPage.test.tsx` and a view's overview in
 * `IdeaOverview.test.tsx`: one file ran its coverage data past what a string can hold.
 */
describe('IdeaModule', () => {
  beforeEach(() => {
    resetModuleTest()
    startTestTelemetry()
  })

  it('reads each process once: its list through the shared list read with whether the user is a processor, a pair only by its old lists', async () => {
    const { dataAdapter } = renderModule({
      dataAdapter: adapter({ getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD, PAIR])) })
    })
    await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    expect(dataAdapter.getIdeaProcesses).toHaveBeenCalledTimes(1)
    expect(dataAdapter.getIdeaProcesses).toHaveBeenCalledWith('Idékonfigurasjon')
    expect(dataAdapter.getIdeaProcessData).toHaveBeenCalledTimes(1)
    expect(dataAdapter.getIdeaProcessData).toHaveBeenCalledWith(STANDARD)
    expect(dataAdapter.getIdeaPermissions).toHaveBeenCalledTimes(1)
    expect(dataAdapter.getIdeaPermissions).toHaveBeenCalledWith(STANDARD)
    expect(dataAdapter.getLegacyIdeaLists).toHaveBeenCalledTimes(1)
    expect(dataAdapter.getLegacyIdeaLists).toHaveBeenCalledWith(PAIR)
    expect(countedTelemetry().errors).toEqual({})
  })

  it('opens an idea from the overview and from the menu, and goes back to the start page, the focus where the user is (WCAG 2.4.3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderModule({ dataAdapter: processorAdapter() })
    const startHeading = await screen.findByRole('heading', {
      level: 2,
      name: strings.Idea.StartPageHeading
    })
    // The page loaded: the module leaves the focus where the page has it.
    expect(startHeading).not.toHaveFocus()
    await user.click(screen.getByRole('link', { name: 'Til beslutning 1 idé' }))
    const grid = await screen.findByRole('grid', { name: strings.Idea.ViewDecideTitle })
    const menu = screen.getByRole('navigation')
    // The card left with the start page: the menu's current view has the focus.
    expect(within(menu).getByRole('link', { name: strings.Idea.ViewDecideTitle })).toHaveFocus()
    await user.click(within(grid).getByRole('link', { name: 'Solceller på taket' }))
    const title = await screen.findByRole('heading', { level: 2, name: 'Solceller på taket' })
    // The idea's link left with the table: its title has the focus.
    expect(title).toHaveFocus()
    expect(window.location.hash).toBe('#view=decide&ideaId=2')
    // The menu keeps the view's ideas, and its entry leads back to the view's overview. The menu
    // stays, so its links keep the focus.
    expect(within(menu).queryByRole('link', { name: 'Grønt tak' })).toBeNull()
    await user.click(within(menu).getByRole('link', { name: strings.Idea.ViewDecideTitle }))
    expect(
      await screen.findByRole('grid', { name: strings.Idea.ViewDecideTitle })
    ).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: strings.Idea.ViewDecideTitle })).toHaveFocus()
    await user.click(within(menu).getByRole('link', { name: 'Solceller på taket' }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Solceller på taket' })
    ).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Solceller på taket' })).toHaveFocus()
    await user.click(within(menu).getByRole('link', { name: strings.Idea.StartNavText }))
    expect(
      await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    ).toBeInTheDocument()
    expect(window.location.hash).toBe('')
    // The menu left with the view: the card of the view left has the focus.
    expect(screen.getByRole('link', { name: 'Til beslutning 1 idé' })).toHaveFocus()
  })

  it('opens the view and the idea the address names, and «Alle ideer» for a queue the user does not have', async () => {
    window.location.hash = '#view=decide&ideaId=2'
    const first = renderModule({ dataAdapter: processorAdapter() })
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Solceller på taket' })
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('navigation')).getByRole('link', {
        name: strings.Idea.ViewDecideTitle
      })
    ).toBeInTheDocument()
    first.unmount()
    window.location.hash = '#view=recommend'
    renderModule()
    expect(await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })).toBeInTheDocument()
  })

  it('says so when the idea the address names is not in the list', async () => {
    window.location.hash = '#ideaId=99'
    renderModule()
    expect(await screen.findByText(strings.Idea.NoIdeaFoundTitle)).toBeInTheDocument()
    expect(screen.getByText(strings.Idea.NoIdeaFoundErrorMessage)).toBeInTheDocument()
  })

  it('opens an idea under a heading below the page title, its phases a list marking the current, its fields by name and what it waits for under its own heading (WCAG 1.3.1)', async () => {
    window.location.hash = '#ideaId=1'
    renderModule()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Sykkelparkering' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: strings.Idea.WaitingForRecommendationText })
    ).toBeInTheDocument()
    const steps = within(screen.getByRole('list', { name: strings.Idea.PhasesLabel })).getAllByRole(
      'listitem'
    )
    expect(steps.map((step) => step.textContent)).toEqual([
      'Registrert',
      'I behandling, gjenstår',
      'Godkjent, gjenstår',
      'Prosjekt opprettet, gjenstår'
    ])
    expect(steps[0]).toHaveAttribute('aria-current', 'step')
    expect(steps[1]).not.toHaveAttribute('aria-current')
    // The registration's fields, without the title the heading shows, and no recommendation yet.
    expect(screen.getByText('Bakgrunn')).toBeInTheDocument()
    expect(screen.getByText('Sykler står ute i regnet')).toBeInTheDocument()
    expect(screen.queryByText('Anbefaling')).toBeNull()
    expect(screen.queryByText('Beslutning')).toBeNull()
  })

  it('opens a recommended idea in processing: the registration with its recommendation under their heading, then the processing, and the decision as its status', async () => {
    window.location.hash = '#ideaId=2'
    renderModule()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Solceller på taket' })
    ).toBeInTheDocument()
    const steps = within(screen.getByRole('list', { name: strings.Idea.PhasesLabel })).getAllByRole(
      'listitem'
    )
    expect(steps[1]).toHaveAttribute('aria-current', 'step')
    expect(steps[0]).toHaveTextContent('Registrert, gjennomført')
    expect(screen.getByRole('button', { name: strings.Idea.RegisteredIdeaTitle })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByText('Sparer strøm')).toBeInTheDocument()
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Beslutning: Til vurdering' })
    ).toBeInTheDocument()
  })

  it('opens «Alle ideer» from now on once the user chooses it on the start page, and keeps «Start» in the menu (D15)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const first = renderModule()
    const toggle = await screen.findByRole('switch', { name: strings.Idea.OpenInOverviewLabel })
    expect(toggle).not.toBeChecked()
    await user.click(toggle)
    expect(storedChoices()).toEqual({ openInOverview: true })
    first.unmount()
    renderModule()
    expect(await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })).toBeInTheDocument()
    await user.click(
      within(screen.getByRole('navigation')).getByRole('link', { name: strings.Idea.StartNavText })
    )
    expect(
      await screen.findByRole('switch', { name: strings.Idea.OpenInOverviewLabel })
    ).toBeChecked()
  })

  it('names the menu button, says whether the menu is open, and keeps the focus on the button that takes its place (WCAG 4.1.2, 2.4.3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    window.location.hash = '#view=all'
    renderModule()
    await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
    const name = strings.Idea.NavigationMenuLabel
    const inMenu = screen.getByRole('button', { name })
    expect(inMenu).toHaveAttribute('aria-expanded', 'true')
    await user.click(inMenu)
    // The menu's button goes with the menu, and the one beside the content takes the focus.
    const beside = document.querySelector<HTMLElement>('.hamburger button')
    expect(beside).toHaveAccessibleName(name)
    expect(beside).toHaveAttribute('aria-expanded', 'false')
    expect(beside).toHaveFocus()
    await user.click(beside)
    expect(document.activeElement).toHaveAccessibleName(name)
    expect(document.activeElement).toHaveAttribute('aria-expanded', 'true')
  })

  it('closes the menu when the window narrows after the page has loaded, as with zoom (WCAG 1.4.10)', async () => {
    const matchMedia = window.matchMedia
    let narrowed: (event: { matches: boolean }) => void = () => undefined
    window.matchMedia = (query: string) =>
      ({
        ...matchMedia(query),
        matches: false,
        addEventListener: (_type: string, listener: any) => {
          if (query === '(max-width: 480px)') narrowed = listener
        },
        removeEventListener: () => undefined
      }) as MediaQueryList
    try {
      window.location.hash = '#view=all'
      renderModule()
      await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
      const name = strings.Idea.NavigationMenuLabel
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'true')
      act(() => narrowed({ matches: true }))
      expect(document.querySelector('.hamburger button')).toHaveAttribute('aria-expanded', 'false')
    } finally {
      window.matchMedia = matchMedia
    }
  })

  describe('on a narrow screen', () => {
    const matchMedia = window.matchMedia
    beforeEach(() => {
      window.matchMedia = (query: string) =>
        ({ ...matchMedia(query), matches: query === '(max-width: 480px)' }) as MediaQueryList
    })
    afterEach(() => {
      window.matchMedia = matchMedia
    })

    it('starts with the menu closed, where it took the whole width and left the ideas none (WCAG 1.4.10)', async () => {
      window.location.hash = '#view=all'
      renderModule()
      await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
      const beside = document.querySelector<HTMLElement>('.hamburger button')
      expect(beside).toHaveAccessibleName(strings.Idea.NavigationMenuLabel)
      expect(beside).toHaveAttribute('aria-expanded', 'false')
    })

    it('closes the menu once an idea is chosen, and gives the focus to the button beside it', async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 })
      window.location.hash = '#view=all'
      renderModule()
      await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
      await user.click(document.querySelector<HTMLElement>('.hamburger button'))
      await user.click(
        within(screen.getByRole('navigation')).getByRole('link', { name: 'Sykkelparkering' })
      )
      expect(
        await screen.findByRole('heading', { level: 2, name: 'Sykkelparkering' })
      ).toBeInTheDocument()
      const beside = document.querySelector<HTMLElement>('.hamburger button')
      expect(beside).toHaveAttribute('aria-expanded', 'false')
      expect(beside).toHaveFocus()
    })
  })

  it('tells a site administrator how to move a process not moved yet', async () => {
    renderModule({
      dataAdapter: adapter({ getIdeaProcesses: jest.fn(() => Promise.resolve([PAIR])) }),
      isSiteAdmin: true
    })
    expect(await screen.findByText(strings.Idea.NotMovedAdminText)).toBeInTheDocument()
  })

  it("shows a process's title as text, not as markup", async () => {
    const title = 'Gammel <b>prosess</b>'
    renderModule({
      dataAdapter: adapter({ getIdeaProcesses: jest.fn(() => Promise.resolve([pairNamed(title)])) })
    })
    expect(await screen.findByText(format(strings.Idea.NotMovedText, title))).toBeInTheDocument()
    expect(document.querySelector('b')).toBeNull()
  })

  it("tells when a process's idea list cannot be read, and counts it once by its code", async () => {
    const error = Object.assign(new Error("List 'Ideer' does not exist"), { status: 404 })
    renderModule({
      dataAdapter: adapter({ getIdeaProcessData: jest.fn(() => Promise.reject(error)) })
    })
    expect(await screen.findByText(strings.Idea.ProcessListErrorTitle)).toBeInTheDocument()
    expect(screen.getByText(format(strings.Idea.ListNotReadableText, 'Ideer'))).toBeInTheDocument()
    await waitFor(() =>
      expect(countedTelemetry().errors).toEqual({
        [`IdeaModuleWebPart ${errorCodeFrom(error)} ${errorHttpStatusFrom(error)}`]: 1
      })
    )
  })

  it('tells when Idékonfigurasjon cannot be read, and reads no list', async () => {
    const { dataAdapter } = renderModule({
      dataAdapter: adapter({
        getIdeaProcesses: jest.fn(() => Promise.reject(new Error('Tilgang nektet')))
      })
    })
    expect(await screen.findByText(strings.Idea.ConfigurationErrorTitle)).toBeInTheDocument()
    expect(
      screen.getByText(format(strings.Idea.ListNotReadableText, 'Idékonfigurasjon'))
    ).toBeInTheDocument()
    expect(dataAdapter.getIdeaProcessData).not.toHaveBeenCalled()
  })

  it('tells when no idea process is set up', async () => {
    renderModule({
      dataAdapter: adapter({ getIdeaProcesses: jest.fn(() => Promise.resolve([])) })
    })
    expect(await screen.findByText(strings.Idea.NoProcessesTitle)).toBeInTheDocument()
  })
})
