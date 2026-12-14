import { act, renderHook } from '@testing-library/react'
import { IdeaConfigurationModel } from 'models'
import strings from 'PortfolioWebPartsStrings'
import * as React from 'react'
import { IdeaModuleContext, IIdeaModuleContext } from '../context'
import { IDEA_VIEWS } from '../ideaViews'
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
  ['Title', 'Tittel'],
  ['Created', 'Opprettet'],
  ['GtIdeaDecision', 'Beslutning']
].map(([fieldName, name]) => ({ key: fieldName, fieldName, name, dataType: 'text' }))

/**
 * The hook in «Alle ideer» of «Standard».
 *
 * @param props The web part's properties that differ
 */
function renderOverview(props: Record<string, any> = {}) {
  const value = {
    props: { showFilters: true, showExcelExportButton: true, ...props },
    process,
    list: { listItems: IDEAS, listColumns: COLUMNS, viewFieldNames: ['Title', 'Created'] },
    view: { view: IDEA_VIEWS.find((view) => view.key === 'all'), ideas: IDEAS },
    hrefFor: () => '#',
    navigate: jest.fn()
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

describe('useIdeaOverview', () => {
  it('groups the rows by phase or by priority from the toolbar, and back to none (D36, D12)', () => {
    const { result } = renderOverview()
    const choices = () => result.current.menuItems[0].items
    expect(choices().map((item) => item.text)).toEqual([
      strings.Idea.GroupByNone,
      strings.Idea.GroupByPhase,
      strings.Idea.GroupByPriority
    ])
    expect(result.current.menuItems[0].checkedValues).toEqual({ groupBy: ['none'] })
    expect(result.current.groups).toBeUndefined()

    act(() => choices()[1].onClick(undefined))
    expect(result.current.menuItems[0].checkedValues).toEqual({ groupBy: ['phase'] })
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

  it('hides the export and the filters when the web part turns them off', () => {
    const { result } = renderOverview({ showFilters: false, showExcelExportButton: false })
    expect(result.current.menuItems.map((item) => !!item.hidden)).toEqual([false, true, true])
    expect(result.current.filterPanelProps).toBeUndefined()
  })
})

describe('getOverviewColumns', () => {
  it("gives the default view's columns in its order, at least 120 pixels wide and starting at 160", () => {
    const columns = getOverviewColumns({
      listItems: [],
      listColumns: [...COLUMNS, { ...COLUMNS[0], key: 'X', fieldName: 'X', minWidth: 200 }],
      viewFieldNames: ['X', 'Title', 'Modified']
    })
    expect(columns.map((column) => [column.fieldName, column.minWidth, column.maxWidth])).toEqual([
      ['X', 200, 160],
      ['Title', 120, 160]
    ])
  })

  it("gives the list's columns less those the default view leaves out, when the view could not be read", () => {
    const columns = getOverviewColumns({
      listItems: [],
      listColumns: COLUMNS,
      autoHiddenViewColumns: ['Created']
    })
    expect(columns.map((column) => column.fieldName)).toEqual(['Title', 'GtIdeaDecision'])
    expect(getOverviewColumns(undefined)).toEqual([])
  })

  it("puts the score, sorted as a number, and the priority after the view's columns, unless the view has them (R5)", () => {
    const scoring = [
      { key: 'GtIdeaScore', fieldName: 'GtIdeaScore', name: 'Score', dataType: 'text' },
      { key: 'GtIdeaPriority', fieldName: 'GtIdeaPriority', name: 'Prioritering', dataType: 'text' }
    ]
    const columns = getOverviewColumns({
      listItems: [],
      listColumns: [...COLUMNS, ...scoring],
      viewFieldNames: ['Title', 'GtIdeaPriority']
    })
    expect(columns.map((column) => [column.fieldName, column['dataType']])).toEqual([
      ['Title', 'text'],
      ['GtIdeaPriority', 'text'],
      ['GtIdeaScore', 'number']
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
