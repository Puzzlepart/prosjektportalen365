// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The workbook is the shared service's, tested there; here the
// service records what it is handed. The library's form, panel and item hook are stand-ins
// (`../__fixtures__/standIns.ts`), which this mock takes from a module that does not import the
// library.
jest.mock('pp365-shared-library/lib/services/ExcelExportService', () => ({
  __esModule: true,
  default: { configure: jest.fn(), export: jest.fn() }
}))
jest.mock('pp365-shared-library', () => ({
  __esModule: true,
  ...jest.requireActual('pp365-shared-library'),
  ...jest.requireActual('../__fixtures__/standIns').sharedLibraryStandIns()
}))

import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { announced } from 'pp365-jest-config/lib/announce'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'PortfolioWebPartsStrings'
import ExcelExportService from 'pp365-shared-library/lib/services/ExcelExportService'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import { LIST, processorAdapter, renderModule } from '../__fixtures__/ideaModule'
import { resetModuleTest } from '../__fixtures__/standIns'

/**
 * A view's overview in the module: the ideas in the default view's columns beside the menu of its
 * ideas, the search, the filters, the grouping's button and the Excel export. How the hook builds
 * the rows, the columns and the grouping is in `useIdeaOverview.test.tsx`.
 */
describe('IdeaOverview', () => {
  beforeEach(() => {
    resetModuleTest()
    startTestTelemetry()
  })

  /** The titles of the ideas the overview's table shows, in its order. */
  const titlesInGrid = (name: string) =>
    within(screen.getByRole('grid', { name }))
      .getAllByRole('link')
      .map((link) => link.textContent)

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
})
