// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The workbook is the shared service's, tested there; here the
// service records what it is handed. The library's form, panel and item hook are stand-ins
// (`__fixtures__/standIns.ts`), which this mock takes from a module that does not import the
// library.
jest.mock('pp365-shared-library/lib/services/ExcelExportService', () => ({
  __esModule: true,
  default: { configure: jest.fn(), export: jest.fn() }
}))
jest.mock('pp365-shared-library', () => ({
  __esModule: true,
  ...jest.requireActual('pp365-shared-library'),
  ...jest.requireActual('./__fixtures__/standIns').sharedLibraryStandIns()
}))

import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { announced } from 'pp365-jest-config/lib/announce'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import ExcelExportService from 'pp365-shared-library/lib/services/ExcelExportService'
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
  pairNamed,
  processorAdapter,
  renderModule,
  STANDARD,
  storedChoices
} from './__fixtures__/ideaModule'
import { resetModuleTest } from './__fixtures__/standIns'

/**
 * The idea module web part: the start page with a card per view by role (D34, D35), or per
 * process (D7); a card's overview with the menu of its ideas by phase; an idea's page; the
 * address; what the user chose on this device (D7, D15); and what it shows instead when a process
 * is not moved, its list cannot be read, or there is no process. What the user does to an idea is
 * in `IdeaModule.actions.test.tsx`: one file ran its coverage data past what a string can hold.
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
    await screen.findByRole('heading', { level: 2, name: strings.Idea.ProcessPickerHeading })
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

  it('opens on the start page: a heading, a sentence and a card for each view everyone has, with its count and description (D35)', async () => {
    const { container } = renderModule()
    expect(
      await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    ).toBeInTheDocument()
    expect(screen.getByText(strings.Idea.StartPageIntro)).toBeInTheDocument()
    const cards = screen.getAllByRole('link')
    expect(cards.map((card) => card.textContent)).toEqual([
      `${strings.Idea.ViewMineTitle}1 idé${strings.Idea.ViewMineDescription}`,
      `${strings.Idea.ViewAllTitle}3 ideer${strings.Idea.ViewAllDescription}`
    ])
    expect(screen.getByRole('link', { name: 'Mine ideer 1 idé' })).toHaveAccessibleDescription(
      strings.Idea.ViewMineDescription
    )
    // No menu on the start page, and no queue for a user who is no processor (D34).
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByText(strings.Idea.ViewRecommendTitle)).toBeNull()
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('gives a processor the four queues, each with its count (D34)', async () => {
    renderModule({ dataAdapter: processorAdapter() })
    await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    expect(screen.getAllByRole('link').map((card) => card.getAttribute('href'))).toEqual([
      '#view=mine',
      '#view=all',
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
  })

  it('leaves the registration and the queues out, and counts it once, when the permission check fails', async () => {
    const error = Object.assign(new Error('Tilgang nektet'), { status: 403 })
    renderModule({
      dataAdapter: adapter({ getIdeaPermissions: jest.fn(() => Promise.reject(error)) })
    })
    await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(screen.queryByText(strings.Idea.RegisterCardTitle)).toBeNull()
    expect(countedTelemetry().errors).toEqual({
      [`IdeaModuleWebPart ${errorCodeFrom(error)} ${errorHttpStatusFrom(error)}`]: 1
    })
  })

  it("opens a card's overview: its ideas in the default view's columns, newest first, and the menu of its ideas by phase (D35)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const { container } = renderModule({ dataAdapter: processorAdapter() })
    await user.click(await screen.findByRole('link', { name: 'Alle ideer 3 ideer' }))
    expect(window.location.hash).toBe('#view=all')
    const grid = await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
    expect(
      within(grid)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual([
      'Tittel',
      'Innmelder',
      'Opprettet',
      'Anbefaling',
      'Idéeier',
      'Beslutning',
      'Score',
      'Prioritering'
    ])
    expect(
      within(grid)
        .getAllByRole('link')
        .map((link) => link.textContent)
    ).toEqual(['Solceller på taket', 'Grønt tak', 'Sykkelparkering'])
    const menu = screen.getByRole('navigation')
    expect(within(menu).getByRole('link', { name: strings.Idea.StartNavText })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: strings.Idea.ViewAllTitle })).toHaveAttribute(
      'aria-current',
      'page'
    )
    // The phases with ideas, in the flow's order, each holding its ideas.
    expect(
      within(menu)
        .getAllByRole('button', { expanded: true })
        .map((category) => category.textContent)
        // The menu's own button, named by its tooltip, has no text.
        .filter(Boolean)
    ).toEqual(['Registrert', 'I behandling', 'Godkjent'])
    expect(within(menu).getByRole('link', { name: 'Grønt tak' })).toHaveAttribute(
      'href',
      '#view=all&ideaId=3'
    )
    expect(await axeComponent(container)).toHaveNoViolations()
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

  it('opens an idea under a heading below the page title, its phases a list marking the current, its fields by name and its status under its own heading (WCAG 1.3.1)', async () => {
    window.location.hash = '#ideaId=1'
    renderModule()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Sykkelparkering' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: strings.Idea.StatusTitle })
    ).toBeInTheDocument()
    const steps = within(screen.getByRole('list', { name: strings.Idea.PhasesLabel })).getAllByRole(
      'listitem'
    )
    expect(steps.map((step) => step.textContent)).toEqual([
      'Registrert',
      'I behandling',
      'Godkjent',
      'Prosjekt opprettet'
    ])
    expect(steps[0]).toHaveAttribute('aria-current', 'step')
    expect(steps[1]).not.toHaveAttribute('aria-current')
    // The registration's fields, without the title the heading shows, and the recommendation as
    // the idea's status.
    expect(screen.getByText('Bakgrunn')).toBeInTheDocument()
    expect(screen.getByText('Sykler står ute i regnet')).toBeInTheDocument()
    expect(screen.getByText('Anbefaling')).toBeInTheDocument()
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
    expect(screen.getByRole('button', { name: strings.Idea.RegisteredIdeaTitle })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByText('Sparer strøm')).toBeInTheDocument()
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument()
    expect(screen.getByText('Beslutning')).toBeInTheDocument()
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

  /** The titles of the ideas the overview's table shows, in its order. */
  const titlesInGrid = (name: string) =>
    within(screen.getByRole('grid', { name }))
      .getAllByRole('link')
      .map((link) => link.textContent)

  it('narrows the overview by the search, tells how many ideas it shows (WCAG 4.1.3), and says when none is left', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    window.location.hash = '#view=all'
    renderModule()
    await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
    const search = screen.getByRole('searchbox', { name: strings.Idea.SearchPlaceholder })
    await user.type(search, 'sol')
    await waitFor(() =>
      expect(titlesInGrid(strings.Idea.ViewAllTitle)).toEqual(['Solceller på taket'])
    )
    await waitFor(() => expect(announced()).toContain('Viser 1 av 3 elementer'), {
      timeout: 10_000
    })
    await user.type(search, 'tak på månen')
    expect(await screen.findByText(strings.Idea.NoIdeasFoundText)).toBeInTheDocument()
  })

  it('narrows the overview by a value chosen in the filter panel', async () => {
    window.location.hash = '#view=all'
    renderModule()
    await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
    fireEvent.click(screen.getByRole('button', { name: strings.FilterText }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Godkjent', hidden: true }))
    await waitFor(() => expect(titlesInGrid(strings.Idea.ViewAllTitle)).toEqual(['Grønt tak']))
  })

  it("offers the grouping in a menu of the toolbar, whose choices the overview's hook test reads", async () => {
    // Opening a Fluent menu under jsdom took over a minute on CI's runner: the choices and what
    // they do are tested on the hook that builds them (useIdeaOverview.test.tsx).
    window.location.hash = '#view=all'
    renderModule()
    await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
    expect(screen.getByRole('button', { name: strings.Idea.GroupByLabel })).toHaveAttribute(
      'aria-haspopup',
      'menu'
    )
  })

  it('exports the ideas the overview shows to Excel, in its order and columns, under the view', async () => {
    window.location.hash = '#view=all'
    renderModule()
    await screen.findByRole('grid', { name: strings.Idea.ViewAllTitle })
    fireEvent.click(screen.getByRole('button', { name: strings.ExcelExportButtonLabel }))
    expect(ExcelExportService.configure).toHaveBeenCalledWith({ name: 'Standard' })
    const [items, columns, fileNamePart] = (ExcelExportService.export as jest.Mock).mock.calls[0]
    expect(items.map((item: any) => item.Title)).toEqual([
      'Solceller på taket',
      'Grønt tak',
      'Sykkelparkering'
    ])
    // The view's columns, the score and the priority, and the criteria's numbers the list has.
    expect(columns.map((column: any) => column.fieldName)).toEqual([
      ...LIST.viewFieldNames,
      'GtIdeaScore',
      'GtIdeaPriority',
      'GtIdeaStrategicNumber'
    ])
    // The priority without the space character SharePoint sorts on.
    expect(items.find((item: any) => item.Id === 3).GtIdeaPriority).toBe('Bør ha')
    expect(fileNamePart).toBe(strings.Idea.ViewAllTitle)
    // Counted for the idea module since 1.16, once the usage contract lists it.
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart excel.exported': 1 })
  })

  it('lets the user pick one of several processes, remembers it on this device, and changes it (D7)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const dataAdapter = adapter({
      getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD, OTHER]))
    })
    const first = renderModule({ dataAdapter })
    expect(
      await screen.findByRole('heading', { level: 2, name: strings.Idea.ProcessPickerHeading })
    ).toBeInTheDocument()
    expect(screen.getAllByRole('link').map((card) => card.textContent)).toEqual([
      'Standard3 ideer',
      'Digitalisering1 idé'
    ])
    await user.click(screen.getByRole('link', { name: 'Digitalisering 1 idé' }))
    expect(await screen.findByRole('link', { name: 'Alle ideer 1 idé' })).toHaveAttribute(
      'href',
      '#process=4&view=all'
    )
    expect(storedChoices()).toEqual({ processId: 4 })
    first.unmount()
    window.location.hash = ''
    renderModule({ dataAdapter })
    expect(await screen.findByRole('link', { name: 'Alle ideer 1 idé' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: strings.Idea.ChangeProcessText }))
    expect(
      await screen.findByRole('heading', { level: 2, name: strings.Idea.ProcessPickerHeading })
    ).toBeInTheDocument()
    expect(storedChoices()).toEqual({})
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

  it('shows a process not moved yet by links to its old lists in place of ideas, with the way to another process (D2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderModule({
      dataAdapter: adapter({ getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD, PAIR])) })
    })
    expect(await screen.findByRole('link', { name: 'Gammel prosess' })).toHaveAccessibleDescription(
      strings.Idea.ProcessNotMovedDescription
    )
    await user.click(screen.getByRole('link', { name: 'Gammel prosess' }))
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
    await user.click(screen.getByRole('button', { name: strings.Idea.ChangeProcessText }))
    expect(
      await screen.findByRole('heading', { level: 2, name: strings.Idea.ProcessPickerHeading })
    ).toBeInTheDocument()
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
