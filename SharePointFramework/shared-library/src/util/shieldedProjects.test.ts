import { isOnProjectSite, normalizeSiteId, withoutOutdatedHubEntries } from './shieldedProjects'

const HUB = '11111111-0000-0000-0000-000000000001'
const ALFA = 'aaaaaaaa-0000-0000-0000-000000000001'
const BETA = 'bbbbbbbb-0000-0000-0000-000000000002'

/** A project's entry in the hub's list, as search gives it. */
const hubEntry = (siteId: string, Title: string) => ({
  GtSiteIdOWSTEXT: siteId,
  SiteId: HUB,
  Title
})

/** A shielded project's properties item on its own site, as search gives it. */
const ownItem = (siteId: string, Title: string) => ({
  GtSiteIdOWSTEXT: siteId,
  SiteId: siteId,
  Title
})

const titles = (projects: { Title: string }[]) => projects.map(({ Title }) => Title)

describe('normalizeSiteId', () => {
  it('gives one form of a site ID, and an empty one for none', () => {
    expect(normalizeSiteId(`{${ALFA.toUpperCase()}}`)).toBe(ALFA)
    expect(normalizeSiteId(ALFA)).toBe(ALFA)
    expect(normalizeSiteId(undefined)).toBe('')
    expect(normalizeSiteId(null)).toBe('')
  })
})

describe('isOnProjectSite', () => {
  it("tells a project's item on its own site from its entry in the hub", () => {
    expect(isOnProjectSite(ownItem(BETA, 'Beta'))).toBe(true)
    expect(isOnProjectSite(hubEntry(BETA, 'Beta'))).toBe(false)
  })

  it('compares the IDs whatever form search gives them in', () => {
    expect(isOnProjectSite({ GtSiteIdOWSTEXT: BETA, SiteId: `{${BETA.toUpperCase()}}` })).toBe(true)
  })

  it('is not on the project site when either ID is missing', () => {
    expect(isOnProjectSite({ GtSiteIdOWSTEXT: BETA })).toBe(false)
    expect(isOnProjectSite({ SiteId: BETA })).toBe(false)
    expect(isOnProjectSite({})).toBe(false)
  })
})

describe('withoutOutdatedHubEntries', () => {
  it("leaves out the hub's old entry of a shielded project, before or after its own item, and keeps the others in their order", () => {
    const projects = [
      hubEntry(BETA, 'Beta, slik den var'),
      hubEntry(ALFA, 'Alfa'),
      ownItem(BETA, 'Beta')
    ]
    expect(titles(withoutOutdatedHubEntries(projects))).toEqual(['Alfa', 'Beta'])
    expect(titles(withoutOutdatedHubEntries([...projects].reverse()))).toEqual(['Beta', 'Alfa'])
  })

  it('knows the entry as the same project when its site ID is written in another form', () => {
    const projects = [
      hubEntry(`{${BETA.toUpperCase()}}`, 'Beta, slik den var'),
      ownItem(BETA, 'Beta')
    ]
    expect(titles(withoutOutdatedHubEntries(projects))).toEqual(['Beta'])
  })

  it('keeps the entry of a project whose own item the user cannot read, and both of two entries in the hub', () => {
    const projects = [hubEntry(BETA, 'Beta'), hubEntry(ALFA, 'Alfa'), hubEntry(ALFA, 'Alfa igjen')]
    expect(withoutOutdatedHubEntries(projects)).toEqual(projects)
  })

  it('keeps items without a site ID, and items whose site is not told', () => {
    const projects = [{ Title: 'Uten område' }, { GtSiteIdOWSTEXT: ALFA, Title: 'Alfa' }]
    expect(withoutOutdatedHubEntries(projects)).toEqual(projects)
  })

  it('reads the project from the property it is given', () => {
    const projects = [
      { ProjectSite: BETA, SiteId: HUB, Title: 'Beta, slik den var' },
      { ProjectSite: BETA, SiteId: BETA, Title: 'Beta' }
    ]
    expect(titles(withoutOutdatedHubEntries(projects, 'ProjectSite'))).toEqual(['Beta'])
    expect(titles(withoutOutdatedHubEntries(projects))).toHaveLength(2)
  })
})
