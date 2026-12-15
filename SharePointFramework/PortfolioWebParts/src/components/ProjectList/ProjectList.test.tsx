// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The data fetch is replaced by what each test puts in `fetched`.
const fetched: { state: Record<string, any> } = { state: {} }
jest.mock('./useProjectListDataFetch', () => ({
  useProjectListDataFetch: (_props: any, setState: (state: any) => void) => {
    const { useEffect } = jest.requireActual('react')
    useEffect(() => {
      setState(fetched.state)
    }, [])
  }
}))
jest.mock('./ProjectMenu', () => ({ ProjectMenu: () => null }))
jest.mock('pp365-projectwebparts/lib/components/ProjectInformationPanel', () => ({
  ProjectInformationPanel: () => null
}))
// The card view sizes itself to its container, which jsdom gives no width; it gets a row's.
jest.mock('react-virtualized-auto-sizer', () => ({
  __esModule: true,
  default: ({ children }: any) => children({ width: 968, height: 880 })
}))

import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { TelemetryProvider } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import * as React from 'react'
import { ProjectList } from './ProjectList'
import { announced } from 'pp365-jest-config/lib/announce'
import { axeComponent } from 'pp365-jest-config/lib/axe'

/**
 * Create a project fixture with access, phase and persona data for list and card views.
 */
function project(title: string, overrides: Record<string, any> = {}) {
  return {
    title,
    url: `/sites/${title.toLowerCase()}`,
    hasUserAccess: true,
    isUserMember: false,
    phase: 'Gjennomføring',
    data: {},
    primaryUser: { name: 'Kari Nordmann' },
    secondaryUser: { name: 'Ola Nordmann' },
    ...overrides
  }
}

const spfxContext = {
  pageContext: {
    web: { absoluteUrl: 'https://contoso.sharepoint.com/sites/hub', id: 'web' },
    site: { id: 'site' },
    user: { email: 'kari@contoso.no' },
    legacyPageContext: { isSiteAdmin: false }
  }
} as any

function renderList(
  state: Record<string, any>,
  defaultRenderMode: 'list' | 'tiles' = 'list',
  props: Record<string, any> = {}
) {
  fetched.state = { isDataLoaded: true, isUserInPortfolioManagerGroup: false, ...state }
  render(
    <TelemetryProvider component='ProjectListWebPart'>
      <AriaLiveAnnouncer>
        <ProjectList
          dataAdapter={{} as any}
          spfxContext={spfxContext}
          defaultRenderMode={defaultRenderMode}
          {...props}
        />
      </AriaLiveAnnouncer>
    </TelemetryProvider>
  )
}

/** As `renderList`, giving back the container to look into with selectors. */
function renderListIn(state: Record<string, any>) {
  renderList(state)
  return { container: document.body }
}

/** The people columns the cards name their roles by. */
const PROJECT_COLUMNS = [
  { internalName: 'GtProjectOwner', fieldName: 'gtprojectowner', name: 'Prosjekteier' },
  { internalName: 'GtProjectManager', fieldName: 'gtprojectmanager', name: 'Prosjektleder' }
]

const projects = () => [
  project('Alfa', { isUserMember: true }),
  project('Bravo'),
  project('Charlie', { hasUserAccess: false })
]
const linkNames = () => screen.getAllByRole('link').map((link) => link.textContent)
const setupUser = () => userEvent.setup({ pointerEventsCheck: 0 })

beforeEach(() => startTestTelemetry())

describe('ProjectList', () => {
  it("shows a tab per vertical the user may see, and the default vertical's projects", async () => {
    renderList({ projects: projects() })
    expect(await screen.findByRole('link', { name: 'Alfa' })).toBeInTheDocument()
    for (const name of [
      strings.ProjectsAccessHeaderText,
      strings.MyProjectsHeaderText,
      strings.ParentProjectsHeaderText,
      strings.ProgramsHeaderText
    ]) {
      expect(screen.getByRole('tab', { name })).toBeInTheDocument()
    }
    // "All projects" is for portfolio managers only.
    expect(screen.queryByRole('tab', { name: strings.AllProjectsHeaderText })).toBeNull()
    expect(linkNames()).toEqual(['Alfa'])
  })

  it('switches vertical on a tab click, and counts each switch once', async () => {
    const user = setupUser()
    renderList({ projects: projects() })
    await screen.findByRole('link', { name: 'Alfa' })
    // The selection the list opens with is no switch.
    expect(countedTelemetry().usage).toEqual({})
    await user.click(screen.getByRole('tab', { name: strings.ProjectsAccessHeaderText }))
    expect(linkNames()).toEqual(['Alfa', 'Bravo'])
    expect(screen.queryByText('Charlie')).toBeNull()
    expect(countedTelemetry().usage).toEqual({ 'ProjectListWebPart tab.switched': 1 })
    await user.click(screen.getByRole('tab', { name: strings.MyProjectsHeaderText }))
    expect(linkNames()).toEqual(['Alfa'])
    // The tab shown already is no switch.
    await user.click(screen.getByRole('tab', { name: strings.MyProjectsHeaderText }))
    expect(countedTelemetry()).toEqual({
      usage: { 'ProjectListWebPart tab.switched': 2 },
      errors: {},
      timings: {}
    })
  })

  it('shows every project, linked or not, to a portfolio manager in the all-projects vertical', async () => {
    const user = setupUser()
    renderList({ projects: projects(), isUserInPortfolioManagerGroup: true })
    await screen.findByRole('link', { name: 'Alfa' })
    await user.click(screen.getByRole('tab', { name: strings.AllProjectsHeaderText }))
    expect(linkNames()).toEqual(['Alfa', 'Bravo'])
    expect(screen.getByText('Charlie')).toBeInTheDocument()
  })

  it('searches the shown vertical', async () => {
    const user = setupUser()
    renderList({ projects: projects() })
    await screen.findByRole('link', { name: 'Alfa' })
    await user.click(screen.getByRole('tab', { name: strings.ProjectsAccessHeaderText }))
    await user.type(screen.getByRole('searchbox'), 'brav')
    expect(linkNames()).toEqual(['Bravo'])
  })

  it("shows a site that awaits the setup first among the user's own projects, with a link to complete it, and in no other vertical", async () => {
    const user = setupUser()
    const awaiting = project('Nytt prosjekt', {
      isUserMember: true,
      isAwaitingSetup: true,
      phase: undefined
    })
    renderList({ projects: projects(), awaitingSetup: [awaiting] }, 'tiles')
    const complete = await screen.findByRole('link', {
      name: format(strings.CompleteSetupAriaLabel, 'Nytt prosjekt')
    })
    expect(complete).toHaveAttribute('href', '/sites/nytt prosjekt')
    expect(complete).toHaveTextContent(strings.CompleteSetupLabel)
    expect(screen.getByText(strings.AwaitingSetupLabel)).toBeInTheDocument()
    // Ahead of the user's project, the only card with project information to open.
    const information = screen.getAllByRole('button', {
      name: strings.ProjectInformationPanelButton
    })
    expect(information).toHaveLength(1)
    expect(
      complete.compareDocumentPosition(information[0]) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    await user.click(screen.getByRole('tab', { name: strings.ProjectsAccessHeaderText }))
    expect(screen.queryByText('Nytt prosjekt')).toBeNull()
    expect(screen.queryByText(strings.AwaitingSetupLabel)).toBeNull()
  })

  it('breaks no rule axe can check in the card and in the row of a site that awaits the setup (WCAG 2.1 A and AA)', async () => {
    const awaiting = () =>
      project('Nytt prosjekt', { isUserMember: true, isAwaitingSetup: true, phase: undefined })
    renderList({ projects: projects(), awaitingSetup: [awaiting()] }, 'tiles')
    const complete = await screen.findByRole('link', {
      name: format(strings.CompleteSetupAriaLabel, 'Nytt prosjekt')
    })
    // The link says what it completes, and starts with the text it shows (WCAG 2.4.4, 2.5.3).
    expect(complete.getAttribute('aria-label').startsWith(complete.textContent)).toBe(true)
    expect(
      await axeComponent(complete.closest('[role="group"]') as HTMLElement)
    ).toHaveNoViolations()
    cleanup()
    renderList({ projects: projects(), awaitingSetup: [awaiting()] })
    const row = (await screen.findByRole('link', { name: 'Nytt prosjekt' })).closest(
      '[role="row"]'
    ) as HTMLElement
    expect(row).toHaveTextContent(strings.AwaitingSetupLabel)
    // The row alone: the grid's headers are the same for every row, and are not this row's.
    expect(await axeComponent(row)).toHaveNoViolations()
  })

  it('tells that a site awaits the setup where the list shows the phase, and finds it by a search', async () => {
    const user = setupUser()
    const awaiting = project('Nytt prosjekt', {
      isUserMember: true,
      isAwaitingSetup: true,
      phase: undefined
    })
    renderList({ projects: projects(), awaitingSetup: [awaiting] })
    expect(await screen.findByRole('link', { name: 'Nytt prosjekt' })).toBeInTheDocument()
    expect(linkNames()).toEqual(['Nytt prosjekt', 'Alfa'])
    expect(screen.getByText(strings.AwaitingSetupLabel)).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox'), 'alf')
    expect(linkNames()).toEqual(['Alfa'])
  })

  it('shows a site that awaits the setup on a hub with no projects yet', async () => {
    const awaiting = project('Nytt prosjekt', { isUserMember: true, isAwaitingSetup: true })
    renderList({ projects: [], awaitingSetup: [awaiting] })
    expect(await screen.findByRole('link', { name: 'Nytt prosjekt' })).toBeInTheDocument()
  })

  it('hides the sites that await the setup when the lookup is turned off', async () => {
    const awaiting = project('Nytt prosjekt', { isUserMember: true, isAwaitingSetup: true })
    renderList({ projects: projects(), awaitingSetup: [awaiting] }, 'list', {
      awaitingSetupMaxAgeDays: 0
    })
    expect(await screen.findByRole('link', { name: 'Alfa' })).toBeInTheDocument()
    expect(screen.queryByText('Nytt prosjekt')).toBeNull()
  })

  it('keeps its cards as the project information opens, so the button that opened it is there to take the focus back (WCAG 2.4.3)', async () => {
    renderList({ projects: projects() }, 'tiles')
    const [open] = await screen.findAllByRole('button', {
      name: strings.ProjectInformationPanelButton
    })
    fireEvent.click(open)
    // The rows were remade on every render of the list, so the button was a new one.
    expect(open.isConnected).toBe(true)
  })

  it("names a card's people by their role, its phase and its type, with no role of their own on the pictures, and lets the keyboard reach them (WCAG 1.1.1, 2.1.1, 4.1.2)", async () => {
    renderList(
      {
        projects: [
          project('Alfa', {
            isUserMember: true,
            template: 'Standardmal',
            // The data adapter gives each person the field's internal name as `role`.
            primaryUser: { name: 'Kari Nordmann', role: 'GtProjectOwner' },
            secondaryUser: { name: 'Ola Nordmann', role: 'GtProjectManager' }
          })
        ]
      },
      'tiles',
      { projectColumns: PROJECT_COLUMNS }
    )
    expect(
      await screen.findByRole('img', {
        name: format(strings.NameValueLabel, 'Prosjekteier', 'Kari Nordmann')
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: format(strings.NameValueLabel, 'Prosjektleder', 'Ola Nordmann')
      })
    ).toBeInTheDocument()
    expect(
      document.querySelectorAll('[role="GtProjectOwner"], [role="GtProjectManager"]')
    ).toHaveLength(0)
    expect(
      screen.getByRole('img', {
        name: format(strings.NameValueLabel, strings.PhaseLabel, 'Gjennomføring')
      })
    ).toBeInTheDocument()
    // The type was a button that did nothing.
    expect(screen.getByRole('img', { name: /\(Standardmal\)$/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Standardmal' })).toBeNull()
    // Each shows its text only in a tooltip, which shows on focus as well as under the pointer.
    for (const name of [
      format(strings.NameValueLabel, 'Prosjekteier', 'Kari Nordmann'),
      format(strings.NameValueLabel, 'Prosjektleder', 'Ola Nordmann'),
      format(strings.NameValueLabel, strings.PhaseLabel, 'Gjennomføring'),
      /\(Standardmal\)$/
    ]) {
      expect(screen.getByRole('img', { name })).toHaveAttribute('tabindex', '0')
    }
  })

  it('names the panel button once, and the link to the project by the project (WCAG 2.4.4, 4.1.2)', async () => {
    renderList({ projects: projects() }, 'tiles')
    const button = await screen.findByRole('button', {
      name: strings.ProjectInformationPanelButton
    })
    expect(button).not.toHaveAttribute('title')
    expect(screen.getByRole('link', { name: 'Alfa' })).toHaveAttribute('href', '/sites/alfa')
  })

  it('names the sort button by the name of the field the cards are sorted by (WCAG 2.4.6)', async () => {
    // It gave the internal name, «Sorter flisene etter: Title», since 1.9.0.
    renderList({ projects: projects() }, 'tiles')
    expect(
      await screen.findByTitle(format(strings.SortCardsByLabel, strings.TitleLabel))
    ).toBeInTheDocument()
  })

  it("names the sort button by the field's project column when the cards are sorted by another field", async () => {
    renderList({ projects: projects() }, 'tiles', {
      sortBy: 'GtProjectPhase',
      projectColumns: [
        ...PROJECT_COLUMNS,
        { internalName: 'GtProjectPhase', fieldName: 'GtProjectPhaseOWSCHCS', name: 'Prosjektfase' }
      ]
    })
    expect(
      await screen.findByTitle(format(strings.SortCardsByLabel, 'Prosjektfase'))
    ).toBeInTheDocument()
  })

  // Selectors where the tree is large: `getByRole` computes it whole per call, and under a full
  // run's load this test took over five seconds by roles (see the testing guide).
  it('ties the projects to the tab of their selection, and names the view mode button by what it does (WCAG 1.3.1, 2.4.6)', async () => {
    const { container } = renderListIn({ projects: projects() })
    await screen.findByText('Alfa', { selector: 'a' })
    const selected = container.querySelector('[role="tab"][aria-selected="true"]')
    expect(container.querySelector('[role="tabpanel"]')).toHaveAttribute(
      'aria-labelledby',
      selected.id
    )
    const viewMode = Array.from(container.querySelectorAll('button[aria-label]')).find((button) =>
      button.getAttribute('aria-label').endsWith(format(strings.RenderModeButtonLabel, ''))
    )
    expect(viewMode).toBeTruthy()
  })

  it('names the projects by their tab only once the tabs are there (WCAG 1.3.1)', () => {
    // While the list loads its tabs are skeletons: the projects named themselves by a tab that was
    // not there.
    const { container } = renderListIn({ isDataLoaded: false })
    expect(container.querySelector('[role="tabpanel"]')).toBeNull()
    for (const element of Array.from(container.querySelectorAll('[aria-labelledby]'))) {
      for (const id of element.getAttribute('aria-labelledby').split(' ')) {
        expect(document.getElementById(id)).not.toBeNull()
      }
    }
  })

  it('tells how many of the selection a search shows (WCAG 4.1.3)', async () => {
    const user = setupUser()
    renderList({ projects: projects() })
    await screen.findByText('Alfa', { selector: 'a' })
    // A Fluent tab draws its text twice, the second to keep its width when selected.
    const tab = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"]')).find((element) =>
      element.textContent.includes(strings.ProjectsAccessHeaderText)
    )
    await user.click(tab)
    await user.type(screen.getByPlaceholderText(/./), 'brav')
    await waitFor(
      () => expect(announced()).toContain(format(strings.ProjectsShownAnnouncement, 1, 2)),
      { timeout: 2000 }
    )
  })

  it('tells when no projects came back', async () => {
    renderList({ projects: [] })
    expect(await screen.findByText(strings.NoProjectsFoundTitle)).toBeInTheDocument()
  })

  it('shows the error when the fetch failed', async () => {
    // A failed fetch leaves no projects; the error is what the user needs to see, not the empty list.
    renderList({ projects: [], error: 'Kilden svarte ikke' })
    expect(await screen.findByText(strings.ErrorFetchingProjectsTitle)).toBeInTheDocument()
    expect(screen.getByText('Kilden svarte ikke')).toBeInTheDocument()
    expect(screen.queryByText(strings.NoProjectsFoundTitle)).toBeNull()
  })
})
