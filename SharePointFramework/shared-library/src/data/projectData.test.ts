import { readProjectDataProperties } from './projectData'

/**
 * A project's row in the hub's Prosjektdata, read for the setup's «Prosjektdata» tab as the
 * project information reads a project's properties.
 */
const FIELDS = [
  { Id: 'f1', InternalName: 'GtProjectGoals', Title: 'Mål', TypeAsString: 'Note' },
  { Id: 'f2', InternalName: 'GtSiteId', Title: 'Område-ID', TypeAsString: 'Text' },
  { Id: 'f3', InternalName: 'Title', Title: 'Tittel', TypeAsString: 'Text' },
  { Id: 'f4', InternalName: 'GtProjectManager', Title: 'Prosjektleder', TypeAsString: 'User' },
  { Id: 'f5', InternalName: 'Author', Title: 'Opprettet av', TypeAsString: 'User' },
  { Id: 'f6', InternalName: 'GtResearchFunding', Title: 'Søknadssum', TypeAsString: 'Currency' },
  { Id: 'f7', InternalName: 'GtArchiveReference', Title: 'Arkivreferanse', TypeAsString: 'Text' },
  { Id: 'f8', InternalName: 'GtBudgetTotal', Title: 'Totalbudsjett', TypeAsString: 'Currency' }
]

const link = (Name: string, overrides: Record<string, any> = {}) => ({
  Name,
  Required: false,
  Hidden: false,
  ...overrides
})

/** The list's content types: one per kind of project, whose fields the list has all of. */
const CONTENT_TYPES = [
  {
    StringId: '0x0100805E00AA',
    FieldLinks: [
      link('Title', { Required: true }),
      link('GtProjectGoals', { Required: true }),
      link('GtSiteId'),
      link('GtProjectManager'),
      link('GtArchiveReference', { Hidden: true }),
      link('GtBudgetTotal'),
      link('GtNotInTheList')
    ],
    // The hub's own: the list's copy of it shows a field it hides.
    Parent: { FieldLinks: [link('GtProjectGoals'), link('GtBudgetTotal', { Hidden: true })] }
  },
  {
    StringId: '0x0100805E00BB',
    FieldLinks: [link('Title', { Required: true }), link('GtResearchFunding', { Required: true })]
  }
]

const COLUMNS = [
  { internalName: 'GtProjectGoals', name: 'Prosjektmål', sortOrder: 20 },
  { internalName: 'GtProjectManager', name: 'Prosjektleder', sortOrder: 15 },
  { internalName: 'Title', name: 'Prosjektnavn', sortOrder: 10 }
]

/**
 * The hub: the list Prosjektdata with one row, and what was asked of it.
 *
 * @param canEdit Whether the user may edit the row; an error is a check that cannot be made
 * @param contentTypeId The row's content type, in the case the item gives it
 */
function hub(canEdit: boolean | Error = true, contentTypeId = '0x0100805e00aa') {
  const asked = { titles: [] as string[], ids: [] as number[], expanded: [] as string[][] }
  const item = {
    fieldValuesAsText: () =>
      Promise.resolve({
        Title: 'Sykkelparkering',
        GtProjectGoals: 'Flere syklende',
        GtProjectManager: 'Kari Nordmann'
      }),
    select: () => ({
      expand: (...names: string[]) => {
        asked.expanded.push(names)
        return () =>
          Promise.resolve({
            Id: 2,
            ContentTypeId: contentTypeId,
            Title: 'Sykkelparkering',
            GtProjectGoals: 'Flere syklende',
            GtProjectManagerId: 7,
            GtProjectManager: { Id: 7, Title: 'Kari Nordmann', EMail: 'kari@contoso.no' }
          })
      }
    }),
    currentUserHasPermissions: () =>
      canEdit instanceof Error ? Promise.reject(canEdit) : Promise.resolve(canEdit)
  }
  const list = {
    items: {
      getById: (id: number) => {
        asked.ids.push(id)
        return item
      }
    },
    contentTypes: { select: () => ({ expand: () => () => Promise.resolve(CONTENT_TYPES) }) },
    select: () => () => Promise.resolve({ Id: 'project-data-list' })
  }
  const web: any = {
    lists: {
      getByTitle: (title: string) => {
        asked.titles.push(title)
        return list
      }
    }
  }
  const portalDataService: any = {
    getListFields: jest.fn(() => Promise.resolve(FIELDS)),
    getProjectColumns: jest.fn(() => Promise.resolve(COLUMNS))
  }
  return { asked, sources: { web, portalDataService, locale: 'nb-no' } }
}

describe('readProjectDataProperties', () => {
  it("reads the row's fields with their values, named and ordered by the hub's project columns", async () => {
    const { asked, sources } = hub()
    const data = await readProjectDataProperties(2, sources)
    expect(data.fields.map((field) => [field.internalName, field.displayName])).toEqual([
      ['Title', 'Prosjektnavn'],
      ['GtProjectManager', 'Prosjektleder'],
      ['GtProjectGoals', 'Prosjektmål'],
      ['GtSiteId', 'Område-ID']
    ])
    const [title, manager, goals, siteId] = data.fields
    expect(title.getParsedValue()).toBe('Sykkelparkering')
    expect(goals.getParsedValue()).toBe('Flere syklende')
    expect(manager.getParsedValue<any[]>()).toEqual([
      expect.objectContaining({ key: 7, text: 'Kari Nordmann', secondaryText: 'kari@contoso.no' })
    ])
    expect(siteId.isEmpty).toBe(true)
    expect(data.id).toBe(2)
    expect(data.fieldValues.id).toBe(2)
    expect(data.listId).toBe('project-data-list')
    expect(asked.ids).toEqual([2])
    expect(new Set(asked.titles)).toEqual(new Set(['Prosjektdata']))
    expect(sources.portalDataService.getListFields).toHaveBeenCalledWith(
      'Prosjektdata',
      undefined,
      sources.web
    )
  })

  it("gives the fields of the row's content type, not every field of the list, required as the content type says", async () => {
    const project = await readProjectDataProperties(2, hub().sources)
    // Not the research project's field, the one the content type hides, the one the hub's hides
    // (the list's copy of it does not), or the list's own.
    expect(project.fields.map((field) => [field.internalName, field.required])).toEqual([
      ['Title', true],
      ['GtProjectManager', false],
      ['GtProjectGoals', true],
      ['GtSiteId', false]
    ])
    const research = await readProjectDataProperties(2, hub(true, '0x0100805E00BB').sources)
    expect(research.fields.map((field) => [field.internalName, field.required])).toEqual([
      ['Title', true],
      ['GtResearchFunding', true]
    ])
  })

  it("keeps the list's fields for a row whose content type the list does not name", async () => {
    const data = await readProjectDataProperties(2, hub(true, '0x0100FF').sources)
    expect(data.fields).toHaveLength(FIELDS.length)
  })

  it("reads the project's own people with their names, not every person field of the list", async () => {
    const { asked, sources } = hub()
    await readProjectDataProperties(2, sources)
    expect(asked.expanded).toEqual([['GtProjectManager']])
  })

  it('tells whether the user may edit the row, and takes a check that fails for a no', async () => {
    expect((await readProjectDataProperties(2, hub(true).sources)).canEdit).toBe(true)
    expect((await readProjectDataProperties(2, hub(false).sources)).canEdit).toBe(false)
    expect((await readProjectDataProperties(2, hub(new Error('403')).sources)).canEdit).toBe(false)
  })
})
