import { act, renderHook } from '@testing-library/react'
import { IdeaConfigurationModel } from 'models'
import strings from 'PortfolioWebPartsStrings'
import * as React from 'react'
import { IdeaModuleContext, IIdeaModuleContext } from '../context'
import { IDEA_VIEWS } from '../ideaViews'
import { OPEN_FORM } from '../reducer'
import { getExportColumns, getOverviewColumns, useIdeaOverview } from './useIdeaOverview'

/**
 * The overview's toolbar and rows, read from the hook that builds them: the grouping's choices
 * are a Fluent menu, which takes too long to open under jsdom on a loaded runner (pp365-testing),
 * so the module's own test asserts only its trigger.
 */
const process = new IdeaConfigurationModel({
  Id: 1,
  Title: 'Standard',
  GtIdeaRegistrationList: 'Ideer',
  GtIdeaRegistrationChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Anbefalt' }
  }),
  GtIdeaProcessingChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Godkjent' }
  })
} as any)

/** Three ideas, one in each of the first three phases, one with a priority. */
const IDEAS = [
  { Id: 1, Title: 'Sykkelparkering', Created: '2026-12-01' },
  {
    Id: 2,
    Title: 'Solceller på taket',
    GtIdeaRecommendation: 'Anbefalt',
    GtIdeaPriority: ' Må ha',
    Created: '2026-12-03'
  },
  {
    Id: 3,
    Title: 'Grønt tak',
    GtIdeaRecommendation: 'Anbefalt',
    GtIdeaDecision: 'Godkjent',
    Created: '2026-12-02'
  }
]

/** The list's columns, as the shared list read gives them, without widths. */
const COLUMNS: any[] = [
  ['Title', 'Tittel', 'Text'],
  ['Created', 'Opprettet', 'DateTime'],
  ['GtIdeaDecision', 'Beslutning', 'Choice']
].map(([fieldName, name, fieldType]) => ({
  key: fieldName,
  fieldName,
  name,
  dataType: 'text',
  data: { fieldType }
}))

/** The priority's column, which the overview adds to the view's own. */
const PRIORITY: any = {
  key: 'GtIdeaPriority',
  fieldName: 'GtIdeaPriority',
  name: 'Prioritering',
  data: { fieldType: 'Calculated' }
}

/**
 * The hook in «Alle ideer» of «Standard», for a user who can add ideas.
 *
 * @param props The web part's properties that differ
 * @param viewFieldNames The fields of the list's default view
 * @param context What differs in the module's context
 */
function renderOverview(
  props: Record<string, any> = {},
  viewFieldNames = ['Title', 'Created'],
  context: Record<string, any> = {}
) {
  const value = {
    props: { showFilters: true, showExcelExportButton: true, ...props },
    process,
    list: { listItems: IDEAS, listColumns: [...COLUMNS, PRIORITY], viewFieldNames },
    view: { view: IDEA_VIEWS.find((view) => view.key === 'all'), ideas: IDEAS },
    permissions: { canAdd: true, isProcessor: false },
    hrefFor: () => '#',
    navigate: jest.fn(),
    dispatch: jest.fn(),
    ...context
  } as unknown as IIdeaModuleContext
  return renderHook(() => useIdeaOverview(), {
    wrapper: ({ children }) => (
      <IdeaModuleContext.Provider value={value}>{children}</IdeaModuleContext.Provider>
    )
  })
}

/** The groups the overview shows, by name and count. */
const groupsOf = (groups: { name: string; count: number }[]) =>
  groups?.map((group) => [group.name, group.count])

/** The toolbar's grouping, after «Registrer ny idé». */
const groupingOf = (menuItems: any[]) => menuItems[1]

describe('useIdeaOverview', () => {
  it('groups the rows by phase or by priority from the toolbar, and back to none (D36, D12)', () => {
    const { result } = renderOverview()
    const choices = () => groupingOf(result.current.menuItems).items
    expect(choices().map((item) => item.text)).toEqual([
      strings.Idea.GroupByNone,
      strings.Idea.GroupByPhase,
      strings.Idea.GroupByPriority
    ])
    expect(groupingOf(result.current.menuItems).checkedValues).toEqual({ groupBy: ['none'] })
    expect(result.current.groups).toBeUndefined()

    act(() => choices()[1].onClick(undefined))
    expect(groupingOf(result.current.menuItems).checkedValues).toEqual({ groupBy: ['phase'] })
    expect(groupsOf(result.current.groups)).toEqual([
      ['Registrert', 1],
      ['I behandling', 1],
      ['Godkjent', 1]
    ])
    expect(result.current.items.map((item) => item.Title)).toEqual([
      'Sykkelparkering',
      'Solceller på taket',
      'Grønt tak'
    ])

    act(() => choices()[2].onClick(undefined))
    expect(groupsOf(result.current.groups)).toEqual([
      ['Må ha', 1],
      ['Ikke satt', 2]
    ])

    act(() => choices()[0].onClick(undefined))
    expect(result.current.groups).toBeUndefined()
  })

  it('groups by a column from its menu, in place of the toolbar, and takes it away again (D75)', () => {
    const { result } = renderOverview({}, ['Title', 'GtIdeaDecision', 'GtIdeaPriority'])
    const column = (fieldName: string) =>
      result.current.columns.find((candidate) => candidate.fieldName === fieldName)
    // The phase's grouping is the column's too: its header is marked.
    act(() => groupingOf(result.current.menuItems).items[1].onClick(undefined))
    expect(result.current.groupedBy).toBe('phase')

    act(() => result.current.onGroupBy(column('GtIdeaDecision')))
    expect(result.current.groupedBy).toBe('GtIdeaDecision')
    expect(groupsOf(result.current.groups)).toEqual([
      ['Beslutning: Godkjent', 1],
      ['Beslutning: Ikke satt', 2]
    ])
    expect(groupingOf(result.current.menuItems).checkedValues).toEqual({ groupBy: [] })

    // The priority in its own order, the same grouping as the toolbar's.
    act(() => result.current.onGroupBy(column('GtIdeaPriority')))
    expect(result.current.groupedBy).toBe('GtIdeaPriority')
    expect(groupsOf(result.current.groups)).toEqual([
      ['Må ha', 1],
      ['Ikke satt', 2]
    ])
    expect(groupingOf(result.current.menuItems).checkedValues).toEqual({ groupBy: ['priority'] })

    act(() => result.current.onGroupBy(column('GtIdeaPriority')))
    expect(result.current.groups).toBeUndefined()
    expect(groupingOf(result.current.menuItems).checkedValues).toEqual({ groupBy: ['none'] })
  })

  it('says on the grouping button what the rows are grouped by, by the column (D106)', () => {
    const owner = { ...COLUMNS[2], key: 'X', fieldName: 'X', name: 'PL-ansvarlig' }
    const { result } = renderOverview({}, ['Title', 'GtIdeaDecision', 'X'], {
      list: {
        listItems: IDEAS,
        listColumns: [...COLUMNS, PRIORITY, owner],
        viewFieldNames: ['Title', 'GtIdeaDecision', 'X']
      }
    })
    const button = () => {
      const { text, description } = groupingOf(result.current.menuItems)
      return [text, description]
    }
    const groupByColumn = (fieldName: string) =>
      act(() =>
        result.current.onGroupBy(
          result.current.columns.find((column) => column.fieldName === fieldName)
        )
      )
    expect(button()).toEqual([null, 'Grupper etter'])
    act(() => groupingOf(result.current.menuItems).items[1].onClick(undefined))
    expect(button()).toEqual(['Gruppert etter fase', undefined])
    act(() => groupingOf(result.current.menuItems).items[2].onClick(undefined))
    expect(button()).toEqual(['Gruppert etter prioritering', undefined])
    groupByColumn('GtIdeaDecision')
    expect(button()).toEqual(['Gruppert etter beslutning', undefined])
    // An abbreviation keeps its capitals.
    groupByColumn('X')
    expect(button()).toEqual(['Gruppert etter PL-ansvarlig', undefined])
    groupByColumn('X')
    expect(button()).toEqual([null, 'Grupper etter'])
  })

  it('opens the column menu with the column, its header and its resize command', () => {
    const { result } = renderOverview()
    const [title] = result.current.columns
    const target = document.createElement('div')
    const resizeColumn = jest.fn()
    act(() => result.current.openMenu(title, target, resizeColumn))
    expect(result.current.menu).toEqual({ column: title, target, resizeColumn })
    act(() => result.current.onDismissMenu())
    expect(result.current.menu).toBeUndefined()
  })

  it('hides the export and the filters when the web part turns them off', () => {
    const { result } = renderOverview({ showFilters: false, showExcelExportButton: false })
    expect(result.current.menuItems.map((item) => !!item.hidden)).toEqual([
      false,
      false,
      true,
      true
    ])
    expect(result.current.filterPanelProps).toBeUndefined()
  })

  it("shows each idea's phase after the title, sorts it in the flow's order and groups by it as the toolbar does (D99)", () => {
    const { result } = renderOverview()
    const phases = () => result.current.items.map((item) => item.phase)
    const [title, phase, priority] = result.current.columns
    expect([title.fieldName, phase.name, priority.fieldName]).toEqual([
      'Title',
      'Fase',
      'GtIdeaPriority'
    ])
    // Newest first, as the list's default view.
    expect(phases()).toEqual(['I behandling', 'Godkjent', 'Registrert'])
    act(() => result.current.onSort(phase, false))
    expect(phases()).toEqual(['Registrert', 'I behandling', 'Godkjent'])
    act(() => result.current.onSort(phase, true))
    expect(phases()).toEqual(['Godkjent', 'I behandling', 'Registrert'])

    act(() => result.current.onGroupBy(phase))
    expect(groupingOf(result.current.menuItems).checkedValues).toEqual({ groupBy: ['phase'] })
    expect(groupsOf(result.current.groups)).toEqual([
      ['Registrert', 1],
      ['I behandling', 1],
      ['Godkjent', 1]
    ])
    act(() => result.current.onGroupBy(phase))
    expect(result.current.groups).toBeUndefined()
  })

  it("filters by the phase first, in the flow's order, and not by the title or the score (D100)", () => {
    const score: any = { key: 'GtIdeaScore', fieldName: 'GtIdeaScore', name: 'Score' }
    const ideas = IDEAS.map((idea) => ({ ...idea, GtIdeaScore: idea.Id }))
    const { result } = renderOverview({}, ['Title', 'GtIdeaDecision'], {
      list: { listItems: ideas, listColumns: [...COLUMNS, score], viewFieldNames: ['Title'] },
      view: { view: IDEA_VIEWS.find((view) => view.key === 'all'), ideas }
    })
    const [phase, ...others] = result.current.filterPanelProps.filters
    expect(others).toEqual([])
    expect(phase.column.name).toBe('Fase')
    expect(phase.items.map((item) => item.name)).toEqual(['Registrert', 'I behandling', 'Godkjent'])
    act(() => result.current.filterPanelProps.onFilterChange(phase.column, [phase.items[1]]))
    expect(result.current.items.map((item) => item.Title)).toEqual(['Solceller på taket'])
    expect(result.current.filterPanelProps.filters[0].items.map((item) => item.selected)).toEqual([
      false,
      true,
      false
    ])
  })

  it("lists the priorities in the filter from «Må ha» to «Ikke satt», without the formula's space character (D100)", () => {
    const priorities = ['\u2006Ikke satt', '\u2001Bør ha', '\u2000Må ha']
    const ideas = IDEAS.map((idea, index) => ({ ...idea, GtIdeaPriority: priorities[index] }))
    const { result } = renderOverview({}, ['Title'], {
      view: { view: IDEA_VIEWS.find((view) => view.key === 'all'), ideas }
    })
    const priority = result.current.filterPanelProps.filters[1]
    expect(priority.items.map((item) => item.name)).toEqual(['Må ha', 'Bør ha', 'Ikke satt'])
    act(() => result.current.filterPanelProps.onFilterChange(priority.column, [priority.items[0]]))
    expect(result.current.items.map((item) => item.Title)).toEqual(['Grønt tak'])
  })

  it('opens the registration from the toolbar for a user who can add ideas, also where there is none yet (D101)', () => {
    const dispatch = jest.fn()
    const view = IDEA_VIEWS.find((candidate) => candidate.key === 'mine')
    const { result } = renderOverview({}, undefined, { dispatch, view: { view, ideas: [] } })
    const shown = result.current.menuItems.filter((item) => !item.hidden)
    expect(shown.map((item) => item.text)).toEqual([strings.Idea.RegisterIdeaText])
    // Nothing to search, but the list header shows for the button.
    expect(result.current.searchBox).toBeUndefined()
    expect(result.current.hideCommands).toBe(false)
    act(() => shown[0].onClick(undefined))
    expect(dispatch).toHaveBeenCalledWith(OPEN_FORM({}))
  })

  it('leaves the registration out for a user who cannot add ideas, and the commands where there is none', () => {
    const permissions = { canAdd: false, isProcessor: false }
    const { result } = renderOverview({}, undefined, { permissions })
    expect(result.current.menuItems.map((item) => item.text)).not.toContain(
      strings.Idea.RegisterIdeaText
    )
    expect(result.current.hideCommands).toBe(false)
    const view = { view: IDEA_VIEWS.find((candidate) => candidate.key === 'mine'), ideas: [] }
    const empty = renderOverview({}, undefined, { permissions, view })
    expect(empty.result.current.hideCommands).toBe(true)
  })
})

describe('getOverviewColumns', () => {
  it("gives the default view's columns in its order with the phase after the title, at least 120 pixels wide and starting at 160", () => {
    const columns = getOverviewColumns({
      listItems: [],
      listColumns: [...COLUMNS, { ...COLUMNS[0], key: 'X', fieldName: 'X', minWidth: 200 }],
      viewFieldNames: ['X', 'Title', 'Modified']
    })
    expect(columns.map((column) => [column.fieldName, column.minWidth, column.maxWidth])).toEqual([
      ['X', 200, 160],
      ['Title', 120, 160],
      ['phase', 130, 160]
    ])
  })

  it("gives the list's columns less those the default view leaves out, when the view could not be read", () => {
    const columns = getOverviewColumns({
      listItems: [],
      listColumns: COLUMNS,
      autoHiddenViewColumns: ['Created']
    })
    expect(columns.map((column) => column.fieldName)).toEqual(['Title', 'phase', 'GtIdeaDecision'])
    expect(getOverviewColumns(undefined)).toEqual([])
  })

  it('groups by the columns whose values repeat, and by the calculated priority, not by a date or the score', () => {
    const calculated = (fieldName: string) => ({
      key: fieldName,
      fieldName,
      name: fieldName,
      data: { fieldType: 'Calculated' }
    })
    const columns = getOverviewColumns({
      listItems: [],
      listColumns: [...COLUMNS, calculated('GtIdeaScore'), calculated('GtIdeaPriority')] as any,
      viewFieldNames: ['Title', 'Created', 'GtIdeaDecision']
    })
    expect(
      columns.filter((column) => column.data.isGroupable).map((column) => column.fieldName)
    ).toEqual(['Title', 'phase', 'GtIdeaPriority', 'GtIdeaDecision'])
  })

  it('puts the score, narrow and sorted as a number, and the priority after the phase, unless the view has them (R5, D99)', () => {
    const scoring = [
      { key: 'GtIdeaScore', fieldName: 'GtIdeaScore', name: 'Score', dataType: 'text' },
      { key: 'GtIdeaPriority', fieldName: 'GtIdeaPriority', name: 'Prioritering', dataType: 'text' }
    ]
    const columnsOf = (viewFieldNames: string[]) =>
      getOverviewColumns({
        listItems: [],
        listColumns: [...COLUMNS, ...scoring],
        viewFieldNames
      })
    const columns = columnsOf(['Title', 'Created', 'GtIdeaDecision'])
    expect(columns.map((column) => column.fieldName)).toEqual([
      'Title',
      'phase',
      'GtIdeaScore',
      'GtIdeaPriority',
      'Created',
      'GtIdeaDecision'
    ])
    expect(columns[2]).toMatchObject({ dataType: 'number', minWidth: 120, maxWidth: 120 })
    // The decision's tag starts with room for the templates' longest value (D104).
    expect(columns[5]).toMatchObject({ minWidth: 120, maxWidth: 200 })
    // An administrator's own place for the priority in the view is kept.
    expect(columnsOf(['Title', 'Created', 'GtIdeaPriority']).map((c) => c.fieldName)).toEqual([
      'Title',
      'phase',
      'GtIdeaScore',
      'Created',
      'GtIdeaPriority'
    ])
  })
})

describe('getExportColumns', () => {
  it("exports the overview's columns and the five criteria's numbers the list has (R5)", () => {
    const number = (fieldName: string) => ({ key: fieldName, fieldName, name: fieldName })
    const list: any = {
      listItems: [],
      listColumns: [...COLUMNS, number('GtIdeaStrategicNumber'), number('GtIdeaRiskNumber')]
    }
    expect(getExportColumns(list, [COLUMNS[0]]).map((column) => column.fieldName)).toEqual([
      'Title',
      'GtIdeaStrategicNumber',
      'GtIdeaRiskNumber'
    ])
  })
})
