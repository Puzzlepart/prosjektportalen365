import { createProjectRows, findProjects, hasSeveralHubs } from './projectRows'

/**
 * The rows of the program administration's lists: filtered by the search and, when the projects
 * come from more than one hub, gathered per hub in the hubs' order by name, each in the order the
 * rows came (the list's sort), as the portfolio overview groups. A group of fewer than ten
 * projects starts open, a larger one closed, unless the list opens them all or a search is
 * active.
 */
const HUBS = [
  { url: 'https://t.sharepoint.com/sites/vest', hubSiteId: 'hub-vest', title: 'Vest' },
  { url: 'https://t.sharepoint.com/sites/ost', hubSiteId: 'hub-ost', title: 'Øst' },
  { url: 'https://t.sharepoint.com/sites/nord', hubSiteId: 'hub-nord', title: 'Nord' }
]

const project = (SiteId: string, Title: string, HubSiteId = 'hub-vest', Created?: string) => ({
  SiteId,
  Title,
  HubSiteId,
  Created
})

const titles = (rows: Record<string, any>[]) => rows.map((row) => row.Title)

describe('createProjectRows', () => {
  it('gives the rows as they are, without groups, when they come from one hub', () => {
    const projects = [project('c', 'Charlie'), project('a', 'Alfa')]
    expect(createProjectRows(projects, { isGrouped: false, programHubs: HUBS })).toEqual({
      rows: projects
    })
  })

  it('gathers projects from several hubs per hub, the hubs by name and each in the order it came', () => {
    const { rows, groups } = createProjectRows(
      [
        project('v2', 'Vest 2', 'hub-vest'),
        project('o1', 'Øst 1', 'hub-ost'),
        project('n1', 'Nord 1', 'hub-nord'),
        project('v1', 'Vest 1', 'hub-vest')
      ],
      { isGrouped: true, programHubs: HUBS }
    )
    expect(titles(rows)).toEqual(['Nord 1', 'Vest 2', 'Vest 1', 'Øst 1'])
    expect(groups).toEqual([
      { key: 'hub-nord', name: 'Nord', startIndex: 0, count: 1, isCollapsed: false },
      { key: 'hub-vest', name: 'Vest', startIndex: 1, count: 2, isCollapsed: false },
      { key: 'hub-ost', name: 'Øst', startIndex: 3, count: 1, isCollapsed: false }
    ])
  })

  it('names a hub the program does not list by the title or address the row carries', () => {
    const { groups } = createProjectRows(
      [
        { ...project('a', 'Alfa', 'hub-x'), HubSiteTitle: 'Annen hub' },
        { ...project('b', 'Bravo', 'hub-y'), HubSiteUrl: 'https://t.sharepoint.com/sites/y' }
      ],
      { isGrouped: true, programHubs: [] }
    )
    expect(groups.map((group) => group.name)).toEqual([
      'Annen hub',
      'https://t.sharepoint.com/sites/y'
    ])
  })

  it('opens groups of fewer than ten at once, larger ones on request, and all of them in a search or when asked', () => {
    const many = Array.from({ length: 10 }, (_, i) => project(`v${i}`, `Vest ${i}`, 'hub-vest'))
    const projects = [...many, project('o1', 'Øst 1', 'hub-ost')]
    const collapsed = (options: Partial<Parameters<typeof createProjectRows>[1]>) =>
      createProjectRows(projects, { isGrouped: true, programHubs: HUBS, ...options }).groups.map(
        (group) => group.isCollapsed
      )
    expect(collapsed({})).toEqual([true, false])
    expect(collapsed({ defaultGroupsExpanded: true })).toEqual([false, false])
    expect(collapsed({ isSearching: true })).toEqual([false, false])
  })

  it('keeps the grouping while a search finds projects in one hub only', () => {
    const projects = [project('v1', 'Vest 1', 'hub-vest'), project('o1', 'Øst 1', 'hub-ost')]
    const { rows, groups } = createProjectRows(findProjects(projects, 'øst'), {
      isGrouped: hasSeveralHubs(projects),
      isSearching: true,
      programHubs: HUBS
    })
    expect(titles(rows)).toEqual(['Øst 1'])
    expect(groups).toEqual([
      { key: 'hub-ost', name: 'Øst', startIndex: 0, count: 1, isCollapsed: false }
    ])
  })
})

describe('findProjects', () => {
  it('finds the projects by their title, ignoring case, and every project without a search', () => {
    const projects = [project('c', 'Charlie'), project('a', 'alfa'), project('d', 'Alfabet')]
    expect(titles(findProjects(projects, 'ALF'))).toEqual(['alfa', 'Alfabet'])
    expect(findProjects(projects)).toHaveLength(3)
  })
})

describe('hasSeveralHubs', () => {
  it('counts the hubs, not the projects without one', () => {
    expect(hasSeveralHubs([project('a', 'Alfa'), project('b', 'Bravo')])).toBe(false)
    expect(hasSeveralHubs([project('a', 'Alfa'), project('b', 'Bravo', null)])).toBe(false)
    expect(hasSeveralHubs([project('a', 'Alfa'), project('b', 'Bravo', 'hub-ost')])).toBe(true)
  })
})
