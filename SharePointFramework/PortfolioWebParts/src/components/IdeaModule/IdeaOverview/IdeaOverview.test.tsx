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

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { announced } from 'pp365-jest-config/lib/announce'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import ExcelExportService from 'pp365-shared-library/lib/services/ExcelExportService'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import React from 'react'
import { levelOf, LIST, processorAdapter, renderModule, SCORED } from '../__fixtures__/ideaModule'
import { resetModuleTest } from '../__fixtures__/standIns'
import { readScoring } from '../ideaScoring'
import { ScoreDetails } from './ScoreCell/ScoreDetails'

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
      'Fase',
      'Score',
      'Prioritering',
      'Innmelder',
      'Opprettet',
      'Anbefaling',
      'Idéeier',
      'Beslutning'
    ])
    // The phase as the start page's tag (D99), each in its own colour (D102).
    expect(
      ['Registrert', 'I behandling'].map((name) =>
        within(grid).getByText(name).closest('.fui-Tag').className.split(' ')
      )
    ).toEqual([
      expect.arrayContaining(['phaseTag', 'registration']),
      expect.arrayContaining(['phaseTag', 'processing'])
    ])
    // The recommendation as a neutral tag with its whole text (D104).
    const [recommendation] = within(grid).getAllByTitle('Anbefalt')
    expect(recommendation).toHaveClass('fui-Tag', 'statusTag')
    expect(recommendation).not.toHaveClass('phaseTag')
    // The priority after an icon of its own shape (D103).
    expect(within(grid).getByTitle('Bør ha').querySelector('.should svg')).toBeInTheDocument()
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

  /** The scores that show their criteria, and what describes each. */
  const scoreCells = (grid: HTMLElement) =>
    Array.from(grid.querySelectorAll<HTMLElement>('[aria-describedby*="idea-score"]'))
  const described = (cell: HTMLElement) =>
    document.getElementById(cell.getAttribute('aria-describedby')).textContent

  it('gives a score the focus, for the tooltip with its five criteria, and describes it by them (D112, WCAG 2.1.1)', async () => {
    window.location.hash = '#view=all'
    renderModule()
    const grid = await screen.findByLabelText(strings.Idea.ViewAllTitle, {
      selector: '[role=grid]'
    })
    // Only the scored idea has something to show: the others' cells take no focus.
    const [score, ...others] = scoreCells(grid)
    expect(others).toHaveLength(0)
    expect(score).toHaveAttribute('role', 'img')
    expect(score).toHaveAttribute('aria-label', 'Score: 19')
    expect(score).toHaveAttribute('tabindex', '0')
    expect(described(score)).toBe(
      'Strategisk verdi: 5, Kvalitativ nyttevirkning: 4, Økonomisk nyttevirkning: 4, ' +
        `Operasjonelt behov: 3, Risiko: 3. ${strings.Idea.ScoreScaleText}`
    )
  })

  // Rendered on its own: under jsdom Fluent spends half a minute on placing an open tooltip.
  it('shows the five criteria with their numbers, one not set, and the adjustment (D112)', () => {
    const scoring = readScoring(
      { ...SCORED, GtIdeaRisk: undefined, GtIdeaManualScore: 2 },
      LIST.fields as any[]
    )
    const { container } = render(<ScoreDetails scoring={scoring} />)
    expect(
      Array.from(container.querySelectorAll('dl > div')).map((row) => row.textContent)
    ).toEqual([
      'Strategisk verdi5',
      'Kvalitativ nyttevirkning4',
      'Økonomisk nyttevirkning4',
      'Operasjonelt behov3',
      `Risiko${strings.NotSet}`,
      'Justering+2'
    ])
    expect(container).toHaveTextContent(strings.Idea.ScoreScaleText)
  })

  it("describes a processor's button to the scoring by the criteria set, those not set and the adjustment (D112)", async () => {
    const [, considered, approved] = LIST.listItems
    window.location.hash = '#view=all'
    renderModule({
      dataAdapter: {
        ...processorAdapter(),
        getIdeaProcessData: jest.fn(() =>
          Promise.resolve({
            ...LIST,
            listItems: [
              { ...considered, GtIdeaRisk: levelOf(4, 5) },
              { ...approved, GtIdeaScore: 17, GtIdeaManualScore: -2 }
            ]
          })
        )
      }
    })
    const grid = await screen.findByLabelText(strings.Idea.ViewAllTitle, {
      selector: '[role=grid]'
    })
    const [partly, adjusted] = scoreCells(grid)
    expect(partly.tagName).toBe('BUTTON')
    expect(partly).toHaveTextContent(format(strings.Idea.ScoredCountText, 1, 5))
    expect(described(partly)).toContain(`Strategisk verdi: ${strings.NotSet}, `)
    expect(described(partly)).toContain('Risiko: 5. ')
    expect(described(adjusted)).toContain('Risiko: 3, Justering: -2. ')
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
    // «Godkjent» is a phase too, whose filter comes first (D100).
    const [phase, decision] = screen.getAllByRole('checkbox', { name: 'Godkjent', hidden: true })
    expect(decision).toBeDefined()
    fireEvent.click(phase)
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
    // The overview's columns, and the criteria's numbers the list has.
    const [title, ...others] = LIST.viewFieldNames
    expect(columns.map((column: any) => column.fieldName)).toEqual([
      title,
      'phase',
      'GtIdeaScore',
      'GtIdeaPriority',
      ...others,
      'GtIdeaStrategicNumber'
    ])
    expect(items.map((item: any) => item.phase)).toEqual(['I behandling', 'Godkjent', 'Registrert'])
    // The priority without the space character SharePoint sorts on.
    expect(items.find((item: any) => item.Id === 3).GtIdeaPriority).toBe('Bør ha')
    expect(fileNamePart).toBe(strings.Idea.ViewAllTitle)
    // Counted for the idea module since 1.16, once the usage contract lists it.
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart excel.exported': 1 })
  })
})
