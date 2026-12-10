// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The ideas overview (the aggregation web part, tested on its own)
// is replaced by a stand-in naming its view.
jest.mock('components', () => {
  const React = jest.requireActual('react')
  return {
    PortfolioAggregation: (props: any) =>
      React.createElement('div', null, `Idéoversikt: ${props.title}`)
  }
})

import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IdeaConfigurationModel } from 'models'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import {
  errorCodeFrom,
  errorHttpStatusFrom,
  TelemetryProvider
} from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import * as React from 'react'
import { IdeaModule } from './IdeaModule'

/**
 * The idea module web part: a loading state, then the navigation with the registered ideas and
 * the ideas in processing of the process shown, the overview of the configured view, an idea's
 * page, and what it shows instead when a process is not moved, its list cannot be read, or there
 * is no process.
 */
const CHOICES = {
  GtIdeaRegistrationChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Anbefalt' }
  }),
  GtIdeaProcessingChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Godkjent' }
  })
}

/** The process on «Ideer», as a fresh installation has it. */
const STANDARD = new IdeaConfigurationModel({
  Id: 1,
  Title: 'Standard',
  GtIdeaRegistrationList: 'Ideer',
  ...CHOICES
} as any)

/**
 * A process whose ideas are still in the old lists.
 *
 * @param title The process's title
 */
function pairNamed(title: string) {
  return new IdeaConfigurationModel({
    Id: 2,
    Title: title,
    GtIdeaRegistrationList: 'Idéregistrering',
    GtIdeaProcessingList: 'Idébehandling',
    ...CHOICES
  } as any)
}

const PAIR = pairNamed('Gammel prosess')

/** The columns of «Ideer» the ideas below fill, as the shared list read names them. */
const COLUMNS = [
  ['Title', 'Tittel'],
  ['GtIdeaBackground', 'Bakgrunn'],
  ['GtIdeaRecommendation', 'Anbefaling'],
  ['GtIdeaRecommendationComment', 'Kommentar til anbefaling'],
  ['GtIdeaOwner', 'Idéeier'],
  ['GtIdeaDecision', 'Beslutning']
].map(([fieldName, name]) => ({ key: fieldName, fieldName, name, dataType: 'text' }))

/** «Ideer»: one idea registered, and one recommended and under consideration. */
const LIST = {
  listItems: [
    { Id: 1, Title: 'Sykkelparkering', GtIdeaBackground: 'Sykler står ute i regnet' },
    {
      Id: 2,
      Title: 'Solceller på taket',
      GtIdeaRecommendation: 'Anbefalt',
      GtIdeaRecommendationComment: 'Sparer strøm',
      GtIdeaOwner: 'Kari Nordmann',
      GtIdeaDecision: 'Under vurdering'
    }
  ],
  listColumns: COLUMNS
}

const LEGACY_LISTS = [
  { title: 'Idéregistrering', url: '/sites/hub/Lists/Ideregistrering/AllItems.aspx' },
  { title: 'Idébehandling', url: '/sites/hub/Lists/Idebehandling/AllItems.aspx' }
]

/**
 * The data adapter: the two processes, «Ideer» for the first and the old lists for the second.
 *
 * @param reads Reads that answer otherwise
 */
function adapter(reads: Record<string, jest.Mock> = {}) {
  return {
    getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD, PAIR])),
    getIdeaProcessData: jest.fn(() => Promise.resolve(LIST)),
    getLegacyIdeaLists: jest.fn(() => Promise.resolve(LEGACY_LISTS)),
    ...reads
  }
}

/**
 * The module on the hub, as the web part renders it.
 *
 * @param options The views of the overview, the data adapter, and whether the user is a site
 *  administrator
 */
function renderModule({
  views = [{ id: 1, title: 'Alle idéer' }],
  dataAdapter = adapter(),
  isSiteAdmin = false
}: { views?: any[]; dataAdapter?: Record<string, jest.Mock>; isSiteAdmin?: boolean } = {}) {
  render(
    <TelemetryProvider component='IdeaModuleWebPart'>
      <IdeaModule
        title='Idémodul'
        ideaConfigurationList='Idékonfigurasjon'
        ideaConfiguration='Standard'
        dataAdapter={dataAdapter as any}
        configuration={{ views, columns: [], refiners: [] } as any}
        isSiteAdmin={isSiteAdmin}
      />
    </TelemetryProvider>
  )
  return dataAdapter
}

describe('IdeaModule', () => {
  beforeEach(() => {
    window.location.hash = ''
    startTestTelemetry()
  })

  it('reads each process once: its list through the shared list read, a pair only by its old lists', async () => {
    const dataAdapter = renderModule()
    await screen.findByText('Idéoversikt: Alle idéer')
    expect(dataAdapter.getIdeaProcesses).toHaveBeenCalledTimes(1)
    expect(dataAdapter.getIdeaProcesses).toHaveBeenCalledWith('Idékonfigurasjon')
    expect(dataAdapter.getIdeaProcessData).toHaveBeenCalledTimes(1)
    expect(dataAdapter.getIdeaProcessData).toHaveBeenCalledWith(STANDARD)
    expect(dataAdapter.getLegacyIdeaLists).toHaveBeenCalledTimes(1)
    expect(dataAdapter.getLegacyIdeaLists).toHaveBeenCalledWith(PAIR)
    expect(countedTelemetry().errors).toEqual({})
  })

  it('lists the ideas in the navigation and opens the overview of the first view', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderModule()
    expect(await screen.findByText('Idéoversikt: Alle idéer')).toBeInTheDocument()
    expect(screen.getByText('Sykkelparkering')).toBeInTheDocument()
    // The ideas in processing sit in a collapsed category until it is opened.
    await user.click(screen.getByText(strings.Idea.ProcessingIdeasTitle))
    expect(await screen.findByText('Solceller på taket')).toBeInTheDocument()
    // The first process is left out of the address, so a hub with one keeps the addresses it had.
    expect(window.location.hash).toBe('#viewId=1')
  })

  it('names the menu button, says whether the menu is open, and keeps the focus on the button that takes its place (WCAG 4.1.2, 2.4.3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderModule()
    await screen.findByText('Idéoversikt: Alle idéer')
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
      renderModule()
      await screen.findByText('Idéoversikt: Alle idéer')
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
      renderModule()
      expect(await screen.findByText('Idéoversikt: Alle idéer')).toBeInTheDocument()
      const beside = document.querySelector<HTMLElement>('.hamburger button')
      expect(beside).toHaveAccessibleName(strings.Idea.NavigationMenuLabel)
      expect(beside).toHaveAttribute('aria-expanded', 'false')
    })

    it('closes the menu once an idea is chosen, and gives the focus to the button beside it', async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 })
      renderModule()
      await screen.findByText('Idéoversikt: Alle idéer')
      await user.click(document.querySelector<HTMLElement>('.hamburger button'))
      await user.click(screen.getByText('Sykkelparkering'))
      expect(
        await screen.findByRole('heading', { level: 2, name: 'Sykkelparkering' })
      ).toBeInTheDocument()
      const beside = document.querySelector<HTMLElement>('.hamburger button')
      expect(beside).toHaveAttribute('aria-expanded', 'false')
      expect(beside).toHaveFocus()
    })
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
    // The phases were tabs that did nothing, the others disabled and the arrows between them
    // nameless tabs.
    expect(screen.queryByRole('tab')).toBeNull()
    const steps = within(screen.getByRole('list', { name: strings.Idea.PhasesLabel })).getAllByRole(
      'listitem'
    )
    expect(steps.map((step) => step.textContent)).toEqual([
      strings.Idea.RegistrationPhaseTitle,
      strings.Idea.ProcessingPhaseTitle,
      strings.Idea.ApprovedPhaseTitle,
      strings.Idea.ProvisionAreaTitle
    ])
    expect(steps[0]).toHaveAttribute('aria-current', 'step')
    expect(steps[1]).not.toHaveAttribute('aria-current')
    // The registration's fields, without the title the heading shows, and the recommendation as
    // the idea's status.
    expect(screen.getByText('Bakgrunn')).toBeInTheDocument()
    expect(screen.getByText('Sykler står ute i regnet')).toBeInTheDocument()
    expect(screen.queryByText('Tittel')).toBeNull()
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
    expect(screen.getByText('Idéeier')).toBeInTheDocument()
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument()
    expect(screen.getByText('Beslutning')).toBeInTheDocument()
    expect(screen.getByText('Under vurdering')).toBeInTheDocument()
  })

  it('tells when there is no view to open', async () => {
    renderModule({ views: [] })
    expect(await screen.findByText(strings.NoViewFoundTitle)).toBeInTheDocument()
  })

  it('shows a process not moved yet by links to its old lists in place of ideas (D2)', async () => {
    window.location.hash = '#process=2'
    renderModule()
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
    expect(screen.queryByText('Sykkelparkering')).toBeNull()
  })

  it('tells a site administrator how to move a process not moved yet', async () => {
    window.location.hash = '#process=2'
    renderModule({ isSiteAdmin: true })
    expect(await screen.findByText(strings.Idea.NotMovedAdminText)).toBeInTheDocument()
  })

  it("shows a process's title as text, not as markup", async () => {
    window.location.hash = '#process=2'
    const title = 'Gammel <b>prosess</b>'
    renderModule({
      dataAdapter: adapter({
        getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD, pairNamed(title)]))
      })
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
    const dataAdapter = renderModule({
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
