// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The workbook is the shared service's, tested there; here the
// service records what it is handed.
jest.mock('pp365-shared-library/lib/services/ExcelExportService', () => ({
  __esModule: true,
  default: { configure: jest.fn(), export: jest.fn() }
}))

/** The shared item hook's actions on the idea list, which the tests answer. */
const itemActions = { addItem: jest.fn(), updateItem: jest.fn(), deleteItems: jest.fn() }

/** The shared item hook's actions on Prosjektdata, which the tests answer. */
const projectDataActions = { addItem: jest.fn(), updateItem: jest.fn() }

/** What the stand-in form saves when its button is clicked. */
const form: { properties: Record<string, any> } = { properties: {} }

// The shared form and panel are tested in the library: here the form is a stand-in that names
// itself, lists its fields (a required one marked) and its error, and saves `form.properties`;
// the panel shows its title, body and footer while open; the item hook is `itemActions` on the
// idea list and `projectDataActions` on Prosjektdata.
jest.mock('pp365-shared-library', () => {
  const React = jest.requireActual('react')
  return {
    __esModule: true,
    ...jest.requireActual('pp365-shared-library'),
    CustomEditPanel: (props: any) =>
      React.createElement(
        'div',
        { role: 'dialog', 'aria-label': props.headerText },
        React.createElement(
          'ul',
          { 'aria-label': 'Felt' },
          props.fields.map((field: any) =>
            React.createElement(
              'li',
              { key: field.internalName },
              `${field.internalName}${field.required ? ' *' : ''}`
            )
          )
        ),
        props.submit.error && React.createElement('p', null, props.submit.error),
        React.createElement(
          'button',
          { onClick: () => props.submit.onSubmit({ properties: form.properties }) },
          props.submit.text ?? 'Lagre'
        ),
        React.createElement('button', { onClick: props.onClose }, 'Avbryt')
      ),
    BasePanel: (props: any) =>
      props.open
        ? React.createElement(
            'div',
            { role: 'dialog', 'aria-label': props.headerText },
            props.children,
            props.footer
          )
        : null,
    useListItemActions: (options: { listName?: string }) => ({
      ...(options.listName === 'Prosjektdata' ? projectDataActions : itemActions),
      confirmDialog: null
    })
  }
})

import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IdeaConfigurationModel } from 'models'
import { announced } from 'pp365-jest-config/lib/announce'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import ExcelExportService from 'pp365-shared-library/lib/services/ExcelExportService'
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
import { PROCESSING_FORM_FIELDS, REGISTRATION_FIELDS } from './ideaFlow'

/**
 * The idea module web part: the start page with a card per view by role (D34, D35), or per
 * process (D7); a card's overview with the menu of its ideas by phase; an idea's page; the
 * address; what the user chose on this device (D7, D15); and what it shows instead when a process
 * is not moved, its list cannot be read, or there is no process.
 */
const HUB = 'https://contoso.sharepoint.com/sites/pp365'

const CHOICES = {
  GtIdeaRegistrationChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Anbefalt' },
    consideration: { choice: 'Vurder', recommendation: 'Under vurdering' }
  }),
  GtIdeaProcessingChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Godkjent' },
    consideration: { choice: 'Vurder', recommendation: 'Til vurdering' }
  })
}

/**
 * A process on one list.
 *
 * @param id The process's id
 * @param title The process's title
 * @param list The idea list
 */
function processOn(id: number, title: string, list: string) {
  return new IdeaConfigurationModel({
    Id: id,
    Title: title,
    GtIdeaRegistrationList: list,
    ...CHOICES
  } as any)
}

/** The process on «Ideer», as a fresh installation has it. */
const STANDARD = processOn(1, 'Standard', 'Ideer')

/** A second process, on a list made by hand. */
const OTHER = processOn(4, 'Digitalisering', 'Digitaliseringsideer')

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
  ['GtIdeaReporter', 'Innmelder'],
  ['Created', 'Opprettet'],
  ['GtIdeaRecommendation', 'Anbefaling'],
  ['GtIdeaRecommendationComment', 'Kommentar til anbefaling'],
  ['GtIdeaOwner', 'Idéeier'],
  ['GtIdeaDecision', 'Beslutning']
].map(([fieldName, name]) => ({ key: fieldName, fieldName, name, dataType: 'text' }))

/**
 * «Ideer»: one idea the user registered, one recommended and under consideration for a decision,
 * and one approved without project data. The default view shows six of the columns.
 */
const LIST = {
  listItems: [
    {
      Id: 1,
      Title: 'Sykkelparkering',
      GtIdeaBackground: 'Sykler står ute i regnet',
      AuthorId: 7,
      Created: '2026-12-01'
    },
    {
      Id: 2,
      Title: 'Solceller på taket',
      GtIdeaRecommendation: 'Anbefalt',
      GtIdeaRecommendationComment: 'Sparer strøm',
      GtIdeaOwner: 'Kari Nordmann',
      GtIdeaDecision: 'Til vurdering',
      Created: '2026-12-03'
    },
    {
      Id: 3,
      Title: 'Grønt tak',
      GtIdeaRecommendation: 'Anbefalt',
      GtIdeaDecision: 'Godkjent',
      Created: '2026-12-02'
    }
  ],
  listColumns: COLUMNS,
  listId: 'list-1',
  // The form's fields, as the list read gives them, the content type's requirement marked.
  fields: [...REGISTRATION_FIELDS, ...PROCESSING_FORM_FIELDS].map((internalName) => ({
    internalName,
    required: ['Title', 'GtIdeaBackground'].includes(internalName)
  })),
  viewFieldNames: [
    'Title',
    'GtIdeaReporter',
    'Created',
    'GtIdeaRecommendation',
    'GtIdeaOwner',
    'GtIdeaDecision'
  ]
}

/** The second process's list: one idea. */
const OTHER_LIST = { ...LIST, listItems: [{ Id: 1, Title: 'Digital søknad' }] }

const LEGACY_LISTS = [
  { title: 'Idéregistrering', url: '/sites/hub/Lists/Ideregistrering/AllItems.aspx' },
  { title: 'Idébehandling', url: '/sites/hub/Lists/Idebehandling/AllItems.aspx' }
]

/**
 * The data adapter: «Standard» on «Ideer», the user not a processor.
 *
 * @param reads Reads that answer otherwise
 */
function adapter(reads: Record<string, jest.Mock> = {}) {
  return {
    getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD])),
    getIdeaProcessData: jest.fn((process: IdeaConfigurationModel) =>
      Promise.resolve(process === OTHER ? OTHER_LIST : LIST)
    ),
    getLegacyIdeaLists: jest.fn(() => Promise.resolve(LEGACY_LISTS)),
    getIdeaPermissions: jest.fn(() => Promise.resolve({ canAdd: true, isProcessor: false })),
    // An idea read again after a save: as it was with what was saved, a new one the user's.
    getIdea: jest.fn((_process: any, id: number) =>
      Promise.resolve({
        ...(LIST.listItems.find((item) => item.Id === id) ?? { AuthorId: 7 }),
        Id: id,
        ...form.properties,
        ...Object.assign(
          {},
          ...itemActions.updateItem.mock.calls
            .filter(([itemId]) => itemId === id)
            .map(([, properties]) => properties)
        )
      })
    ),
    // An idea's row in Prosjektdata, as the form edits it.
    getProjectDataForm: jest.fn((id: number) =>
      Promise.resolve({
        fields: [{ internalName: 'Title' }, { internalName: 'GtProjectOwner' }],
        item: { Id: id, Title: 'Grønt tak' },
        listId: 'project-data'
      })
    ),
    ...reads
  }
}

/** The data adapter for a processor. */
const processorAdapter = () =>
  adapter({
    getIdeaPermissions: jest.fn(() => Promise.resolve({ canAdd: true, isProcessor: true }))
  })

/**
 * The module on the hub, as the web part renders it, for the user with id 7.
 *
 * @param options The data adapter, and whether the user is a site administrator
 */
function renderModule({
  dataAdapter = adapter(),
  isSiteAdmin = false
}: { dataAdapter?: Record<string, jest.Mock>; isSiteAdmin?: boolean } = {}) {
  const rendered = render(
    // The web part's root has Fluent's announcer (`renderReact`), which the list's count needs.
    <AriaLiveAnnouncer>
      <TelemetryProvider component='IdeaModuleWebPart'>
        <IdeaModule
          title='Idémodul'
          ideaConfigurationList='Idékonfigurasjon'
          dataAdapter={dataAdapter as any}
          webAbsoluteUrl={HUB}
          pageContext={{ legacyPageContext: { userId: 7 } } as any}
          isSiteAdmin={isSiteAdmin}
        />
      </TelemetryProvider>
    </AriaLiveAnnouncer>
  )
  return { dataAdapter, ...rendered }
}

/** What the module keeps on this device for the hub. */
const storedChoices = () =>
  JSON.parse(window.localStorage.getItem(`pp_ideaModule_${HUB}`) ?? 'null')

describe('IdeaModule', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/')
    window.localStorage.clear()
    jest.clearAllMocks()
    form.properties = {}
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
    ).toEqual(['Tittel', 'Innmelder', 'Opprettet', 'Anbefaling', 'Idéeier', 'Beslutning'])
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

  it('opens an idea from the overview and from the menu, and goes back to the start page', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderModule({ dataAdapter: processorAdapter() })
    await user.click(await screen.findByRole('link', { name: 'Til beslutning 1 idé' }))
    const grid = await screen.findByRole('grid', { name: strings.Idea.ViewDecideTitle })
    await user.click(within(grid).getByRole('link', { name: 'Solceller på taket' }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Solceller på taket' })
    ).toBeInTheDocument()
    expect(window.location.hash).toBe('#view=decide&ideaId=2')
    // The menu keeps the view's ideas, and its entry leads back to the view's overview.
    const menu = screen.getByRole('navigation')
    expect(within(menu).queryByRole('link', { name: 'Grønt tak' })).toBeNull()
    await user.click(within(menu).getByRole('link', { name: strings.Idea.ViewDecideTitle }))
    expect(
      await screen.findByRole('grid', { name: strings.Idea.ViewDecideTitle })
    ).toBeInTheDocument()
    await user.click(within(menu).getByRole('link', { name: 'Solceller på taket' }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Solceller på taket' })
    ).toBeInTheDocument()
    await user.click(within(menu).getByRole('link', { name: strings.Idea.StartNavText }))
    expect(
      await screen.findByRole('heading', { level: 2, name: strings.Idea.StartPageHeading })
    ).toBeInTheDocument()
    expect(window.location.hash).toBe('')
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
      timeout: 2000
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
    expect(columns.map((column: any) => column.fieldName)).toEqual(LIST.viewFieldNames)
    expect(fileNamePart).toBe(strings.Idea.ViewAllTitle)
    // Counted for the idea module since 1.16, once the usage contract lists it.
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart excel.exported': 1 })
  })

  it('registers an idea from the start page in the shared form, with the user as its reporter, and shows the receipt in the panel (D38)', async () => {
    const { dataAdapter } = renderModule()
    const register = await screen.findByRole('button', { name: strings.Idea.RegisterCardTitle })
    expect(register).toHaveAccessibleDescription(strings.Idea.RegisterCardDescription)
    fireEvent.click(register)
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

  it('opens the form again from the receipt, and says so in the form when a registration fails', async () => {
    renderModule()
    fireEvent.click(await screen.findByRole('button', { name: strings.Idea.RegisterCardTitle }))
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
    expect(screen.queryByRole('button', { name: strings.Idea.DeleteIdeaText })).toBeNull()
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
    expect(screen.queryByRole('button', { name: strings.Idea.DeleteIdeaText })).toBeNull()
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
    fireEvent.click(screen.getByText(strings.Idea.DeleteIdeaText).closest('button'))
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
    expect(dataAdapter.getProjectDataForm).toHaveBeenCalledWith(21)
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
