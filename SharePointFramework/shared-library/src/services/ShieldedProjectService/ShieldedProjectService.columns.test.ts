// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. `site` is the project site as the replacement of a list's own
// columns meets it: its site columns, the list's fields, its items' values (people as `{ user }`,
// terms as `{ term }`, dates as ISO text) and the files in its assets. It behaves as SharePoint
// did when the columns were replaced by hand on a customer's sites: a removed column takes its
// values with it, and a managed metadata column its hidden note too. A JSOM call is queued and
// takes effect when the query runs. `log` is what was done, in order, and `did` what else
// happened.
const LIST_ID = '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f'
const LIST_SOURCE = `{${LIST_ID}}`
const HUB_SOURCE = '{c176320f-7d06-4df5-810f-b1a6288c6a73}'
/** What a list field added from a site column of the project site names as its source. */
const SITE_SOURCE = '{0b9e1d2c-3f4a-4b5c-8d6e-7f8a9b0c1d2e}'
const PEOPLE: Record<number, string> = { 7: 'Kari Nordmann', 12: 'Ola Nordmann', 15: 'Per Hansen' }
const TERMS: Record<string, string> = {
  'a1b2c3d4-0000-4000-8000-000000000001': 'Gjennomføre',
  'a1b2c3d4-0000-4000-8000-000000000002': 'Helse',
  'a1b2c3d4-0000-4000-8000-000000000003': 'Skole'
}

interface IFakeField {
  Id: string
  InternalName: string
  Title: string
  TypeAsString: string
  SchemaXml: string
  CanBeDeleted: boolean
}

const site = {
  siteColumns: new Map<string, string>(),
  fields: [] as IFakeField[],
  items: [] as { id: number; values: Record<string, any> }[],
  files: new Map<string, string>(),
  /** Site columns the list will not take. */
  refusedByList: new Set<string>(),
  /** Whether a column of the list's own cannot be made. */
  refusesListColumns: false,
  /** Fields whose values SharePoint drops when they are written. */
  dropsWrites: new Set<string>(),
  /** What reading a file that is not there answers, and whether a file can be written. */
  missingFileStatus: 404,
  refusesFiles: false,
  hubSiteColumnsUnreadable: false,
  pending: [] as Array<() => void>
}
const did = {
  log: [] as string[],
  versions: 0,
  jsomContexts: 0,
  hubSiteColumnReads: 0,
  backups: [] as any[],
  recycled: [] as string[],
  warnings: [] as string[]
}

const fieldOf = (name: string) => site.fields.find(({ InternalName }) => InternalName === name)
const sameId = (a: string, b: string) =>
  a.replace(/[{}]/g, '').toLowerCase() === b.replace(/[{}]/g, '').toLowerCase()
const attribute = (xml: string, name: string) =>
  new DOMParser().parseFromString(xml, 'text/xml').documentElement.getAttribute(name) ?? undefined
const noteIdOf = (xml: string) =>
  /<Name>TextField<\/Name><Value[^>]*>\{?([^<}]+)\}?</.exec(xml)?.[1]

/** A field of the list as SharePoint reads it, made from the schema with its source. */
function listField(schemaXml: string, source: string): IFakeField {
  const xml = schemaXml
    .replace(/\sSourceID="[^"]*"/, '')
    .replace('<Field ', `<Field SourceID="${source}" `)
  return {
    Id: attribute(xml, 'ID').replace(/[{}]/g, ''),
    InternalName: attribute(xml, 'Name'),
    Title: attribute(xml, 'DisplayName'),
    TypeAsString: attribute(xml, 'Type'),
    SchemaXml: xml,
    CanBeDeleted: true
  }
}

/** A value as JSOM reads it, from the value as `site` keeps it. */
function toJsom(value: any, type: string): any {
  if (value === undefined || value === null) return null
  const user = ({ user: id }: { user: number }) => ({
    get_lookupId: () => id,
    get_lookupValue: () => PEOPLE[id]
  })
  const term = ({ term: guid }: { term: string }) => ({
    get_termGuid: () => guid.toUpperCase(),
    get_label: () => TERMS[guid]
  })
  switch (type) {
    case 'User':
      return user(value)
    case 'UserMulti':
      return value.map(user)
    case 'TaxonomyFieldType':
      return term(value)
    case 'TaxonomyFieldTypeMulti': {
      const terms = value.map(term)
      return {
        getEnumerator: () => {
          let index = -1
          return { moveNext: () => ++index < terms.length, get_current: () => terms[index] }
        }
      }
    }
    case 'URL':
      return { get_url: () => value.url, get_description: () => value.description }
    case 'DateTime':
      return new Date(value)
    default:
      return value
  }
}

/** A value JSOM writes, as `site` keeps it. */
function fromJsom(value: any): any {
  const { FieldUserValue, FieldUrlValue } = (globalThis as any).SP
  if (Array.isArray(value)) return value.map(fromJsom)
  if (value instanceof FieldUserValue) return { user: value.id }
  if (value instanceof FieldUrlValue) return { url: value.url, description: value.description }
  if (value instanceof Date) return value.toISOString()
  return value
}

/** An item JSOM writes to: what it is given takes effect when the item is stored. */
function writableItem(id: number) {
  const changes: Record<string, any> = {}
  const store = () => {
    const item = site.items.find((candidate) => candidate.id === id)
    for (const [name, value] of Object.entries(changes)) {
      if (!fieldOf(name)) throw new Error(`Kolonnen ${name} finnes ikke`)
      did.log.push(`write ${name} ${id}`)
      if (!site.dropsWrites.has(name)) item.values[name] = fromJsom(value)
    }
  }
  return {
    set_item: (name: string, value: any) => (changes[name] = value),
    systemUpdate: () => site.pending.push(store),
    update: () =>
      site.pending.push(() => {
        did.versions++
        store()
      })
  }
}

/** The list as JSOM has it. */
const spList = {
  get_fields: () => ({
    getByInternalNameOrTitle: (name: string) => ({ name }),
    add: (field: { name: string }) => {
      site.pending.push(() => {
        const schemaXml = site.siteColumns.get(field.name)
        if (!schemaXml || site.refusedByList.has(field.name)) {
          throw new Error('Kolonnen kan ikke legges til')
        }
        if (fieldOf(field.name)) throw new Error('Et felt med dette navnet finnes allerede')
        site.fields.push(listField(schemaXml, SITE_SOURCE))
        did.log.push(`add ${field.name}`)
      })
      return field
    },
    addFieldAsXml: (xml: string) => {
      let title: string
      site.pending.push(() => {
        if (site.refusesListColumns) throw new Error('Feltet kan ikke opprettes')
        for (const removed of ['SourceID', 'Version', 'ColName', 'RowOrdinal']) {
          if (attribute(xml, removed)) throw new Error(`The schema still has ${removed}`)
        }
        const field = listField(xml, LIST_SOURCE)
        if (fieldOf(field.InternalName)) throw new Error('Et felt med dette navnet finnes allerede')
        field.Title = title ?? field.Title
        site.fields.push(field)
        did.log.push(`own ${field.InternalName}`)
      })
      return { set_title: (value: string) => (title = value), update: () => undefined }
    }
  }),
  getItems: () => {
    let loaded: any[] = []
    return {
      load: (include: string) => {
        const names = /^Include\((.*)\)$/.exec(include)[1].split(',')
        site.pending.push(() => {
          for (const name of names) {
            if (name !== 'Id' && !fieldOf(name)) throw new Error(`Kolonnen ${name} finnes ikke`)
          }
          loaded = site.items.map(({ id, values }) => ({
            get_id: () => id,
            get_item: (name: string) => toJsom(values[name], fieldOf(name).TypeAsString)
          }))
        })
      },
      getEnumerator: () => {
        let index = -1
        return { moveNext: () => ++index < loaded.length, get_current: () => loaded[index] }
      }
    }
  },
  getItemById: (id: number) => writableItem(id)
}

jest.mock('@pnp/logging', () => {
  // Every `@pnp/*` import is one stub: a proxy keeps its other values.
  const stub = jest.requireActual('@pnp/logging')
  const Logger = {
    write: (message: string, level = 1) => {
      if (level >= 2) did.warnings.push(message)
    },
    log: () => undefined
  }
  return new Proxy(stub, { get: (target, prop) => (prop === 'Logger' ? Logger : target[prop]) })
})
jest.mock('spfx-jsom', () => ({
  __esModule: true,
  default: () => {
    did.jsomContexts++
    return Promise.resolve({
      jsomContext: {
        clientContext: {
          load: (target: { load?: (include: string) => void }, include: string) =>
            target.load?.(include),
          // A managed metadata field: it sets the value by term, as `sp.taxonomy.js` does.
          castTo: ({ name }: { name: string }) => ({
            setFieldValueByValue: (item: any, value: any) =>
              item.set_item(name, { term: value.termGuid }),
            setFieldValueByValueCollection: (item: any, collection: any) =>
              item.set_item(
                name,
                collection.text
                  .split(';#')
                  .filter((part: string) => part !== '-1')
                  .map((part: string) => ({ term: part.split('|')[1] }))
              )
          })
        },
        web: {
          get_fields: () => ({ getByInternalNameOrTitle: (name: string) => ({ name }) }),
          get_lists: () => ({ getByTitle: () => spList })
        }
      }
    })
  },
  ExecuteJsomQuery: () => {
    try {
      site.pending.splice(0).forEach((action) => action())
      return Promise.resolve()
    } catch (error) {
      site.pending = []
      // A JSOM query rejects with the sender and the arguments, not with an error.
      return Promise.reject({ sender: {}, args: { get_message: () => (error as Error).message } })
    }
  }
}))
// What `sp.js` and `sp.taxonomy.js` give a page.
;(globalThis as any).SP = {
  AddFieldOptions: { addFieldInternalNameHint: 8 },
  CamlQuery: { createAllItemsQuery: () => ({}) },
  FieldUserValue: class {
    public id: number
    public set_lookupId(id: number) {
      this.id = id
    }
  },
  FieldUrlValue: class {
    public url: string
    public description: string
    public set_url(url: string) {
      this.url = url
    }
    public set_description(description: string) {
      this.description = description
    }
  },
  Taxonomy: {
    TaxonomyField: class {},
    TaxonomyFieldValue: class {
      public termGuid: string
      public set_label() {
        return undefined
      }
      public set_termGuid(termGuid: string) {
        this.termGuid = termGuid
      }
      public set_wssId() {
        return undefined
      }
    },
    TaxonomyFieldValueCollection: class {
      constructor(
        public context: unknown,
        public text: string
      ) {}
    }
  }
}

import { ShieldedProjectService } from './ShieldedProjectService'

const LIST = 'Prosjektegenskaper'
const PROJECT_CONTENT_TYPE = '0x0100805E9E4FEAAB4F0EABAB2600D30DB70C'
const BACKUP = `/sites/skjermet/SiteAssets/pp365-list-columns-${LIST_ID}.json`
const PHASE_NOTE = 'b8f3c2a1-0d4e-4f5a-9b6c-7d8e9f0a1b2c'
const TAGS_NOTE = 'c9a4d3b2-1e5f-4a6b-8c7d-8e9f0a1b2c3d'
const PHASE = 'a1b2c3d4-0000-4000-8000-000000000001'
const DISTRICT = 'a1b2c3d4-0000-4000-8000-000000000002'
const SCHOOL = 'a1b2c3d4-0000-4000-8000-000000000003'

const ids: Record<string, string> = {}
const idOf = (name: string) =>
  (ids[name] =
    ids[name] ?? `d0000000-0000-4000-8000-${String(Object.keys(ids).length + 1).padStart(12, '0')}`)
const textField = (noteId: string) =>
  `<Customization><ArrayOfProperty><Property><Name>TextField</Name><Value xmlns:q6="http://www.w3.org/2001/XMLSchema" p4:type="q6:string" xmlns:p4="http://www.w3.org/2001/XMLSchema-instance">{${noteId}}</Value></Property></ArrayOfProperty></Customization>`

/**
 * The hub's schema of a field: its site column's, or what its content type says of it with
 * `says`. A managed metadata field names its note.
 */
function hubSchema(name: string, type: string, { says = '', noteId = '', id = idOf(name) } = {}) {
  return `<Field Type="${type}" Name="${name}" StaticName="${name}" DisplayName="${name} (tittel)" ID="{${id}}" SourceID="${HUB_SOURCE}" Version="4" Group="Kolonner for Prosjektportalen (Prosjekt)" ${says}>${noteId ? textField(noteId) : ''}</Field>`
}

/** The fields of the hub's project content type, in its order. */
const HUB_FIELDS: [string, string, Record<string, string>?][] = [
  ['GtSiteId', 'Text'],
  ['GtProjectOwner', 'User'],
  ['GtProjectSupport', 'UserMulti'],
  ['GtStartDate', 'DateTime'],
  ['GtIsProgram', 'Boolean'],
  ['GtProjectServiceArea', 'MultiChoice'],
  ['GtProjectPhase', 'TaxonomyFieldType', { noteId: PHASE_NOTE }],
  ['j25543a5815d485da9a5e0773ad762e9', 'Note', { id: PHASE_NOTE, says: 'Hidden="TRUE"' }],
  ['GtProjectTags', 'TaxonomyFieldTypeMulti', { noteId: TAGS_NOTE }],
  ['GtProjectTagsTaxHTField', 'Note', { id: TAGS_NOTE, says: 'Hidden="TRUE"' }],
  ['GtProjectDocuments', 'URL'],
  // The content type hides the budget in its forms; a status report fills it in.
  ['GtBudgetTotal', 'Currency', { says: 'Hidden="TRUE"' }],
  ['GtParentProject', 'Lookup']
]

/** The values of the project's properties item, and of a second item that has fewer. */
const VALUES = {
  GtSiteId: 'site-2',
  GtProjectOwner: { user: 7 },
  GtProjectSupport: [{ user: 12 }, { user: 15 }],
  GtStartDate: '2026-01-04T23:00:00.000Z',
  GtIsProgram: false,
  GtProjectServiceArea: ['Helse', 'Skole'],
  GtProjectPhase: { term: PHASE },
  GtProjectTags: [{ term: DISTRICT }, { term: SCHOOL }],
  GtProjectDocuments: {
    url: 'https://contoso.sharepoint.com/sites/skjermet',
    description: 'Dokumenter'
  },
  GtBudgetTotal: 1500000,
  GtParentProject: 3
}

const hubWeb = {
  contentTypes: {
    getById: () => ({
      select: () => ({
        expand: () => () =>
          Promise.resolve({
            Fields: [
              {
                Id: idOf('Title'),
                InternalName: 'Title',
                Title: 'Tittel',
                TypeAsString: 'Text',
                SchemaXml: '<Field Type="Text" Name="Title" FromBaseType="TRUE"/>',
                FromBaseType: true
              },
              ...HUB_FIELDS.map(([name, type, options]) => ({
                Id: options?.id ?? idOf(name),
                InternalName: name,
                Title: `${name} (tittel)`,
                TypeAsString: type,
                SchemaXml: hubSchema(name, type, options)
              }))
            ]
          })
      })
    })
  },
  fields: {
    select: () => () => {
      did.hubSiteColumnReads++
      if (site.hubSiteColumnsUnreadable) return Promise.reject(new Error('503 SERVICE UNAVAILABLE'))
      // The hub's own site columns: the budget is not hidden itself.
      return Promise.resolve(
        HUB_FIELDS.map(([name, type, options]) => ({
          InternalName: name,
          SchemaXml: hubSchema(name, type, {
            ...options,
            says: name === 'GtBudgetTotal' ? '' : options?.says
          })
        }))
      )
    }
  }
}

const projectWeb = {
  fields: {
    select: () => () =>
      Promise.resolve([...site.siteColumns.keys()].map((InternalName) => ({ InternalName }))),
    createFieldAsXml: (xml: string) => {
      for (const removed of ['SourceID', 'Version']) {
        if (attribute(xml, removed)) return Promise.reject(new Error(`The schema has ${removed}`))
      }
      site.siteColumns.set(attribute(xml, 'Name'), xml)
      did.log.push(`site column ${attribute(xml, 'Name')}`)
      return Promise.resolve({})
    }
  },
  lists: {
    getByTitle: () => ({
      select: () => () => Promise.resolve({ Id: LIST_ID }),
      fields: {
        select: () => () => Promise.resolve(site.fields.map((field) => ({ ...field }))),
        getById: (id: string) => ({
          delete: () => {
            const field = site.fields.find((candidate) => sameId(candidate.Id, id))
            if (!field) return Promise.reject(new Error('Feltet finnes ikke'))
            if (!field.CanBeDeleted) return Promise.reject(new Error('Feltet kan ikke slettes'))
            // As SharePoint: a managed metadata column takes its hidden note with it.
            const noteId = noteIdOf(field.SchemaXml)
            const removed = [
              field,
              site.fields.find((candidate) => noteId && sameId(candidate.Id, noteId))
            ]
            for (const gone of removed.filter(Boolean)) {
              site.fields = site.fields.filter((candidate) => candidate !== gone)
              for (const item of site.items) delete item.values[gone.InternalName]
              did.log.push(`remove ${gone.InternalName}`)
            }
            return Promise.resolve()
          }
        })
      }
    }),
    ensureSiteAssetsLibrary: () =>
      Promise.resolve({
        rootFolder: {
          files: {
            addUsingPath: (
              name: string,
              content: string,
              { Overwrite }: { Overwrite: boolean }
            ) => {
              if (site.refusesFiles || !Overwrite) return Promise.reject(new Error('Ingen tilgang'))
              const url = `/sites/skjermet/SiteAssets/${name}`
              site.files.set(url, content)
              did.backups.push(JSON.parse(content))
              did.log.push('backup')
              return Promise.resolve({ ServerRelativeUrl: url })
            }
          }
        }
      })
  },
  getFileByServerRelativePath: (url: string) => ({
    getText: () =>
      site.files.has(url)
        ? Promise.resolve(site.files.get(url))
        : Promise.reject(
            Object.assign(new Error('Filen finnes ikke'), { status: site.missingFileStatus })
          ),
    recycle: () => {
      site.files.delete(url)
      did.recycled.push(url)
      return Promise.resolve('')
    }
  })
}

const service = () =>
  new ShieldedProjectService(
    hubWeb as any,
    projectWeb as any,
    'https://contoso.sharepoint.com/sites/skjermet'
  )

const replace = (progressFunc?: (progress: string) => void) =>
  service().replaceListColumns(LIST, PROJECT_CONTENT_TYPE, progressFunc)

/** Whether the list has the field from a site column of the project site. */
const fromSiteColumn = (name: string) =>
  fieldOf(name)?.SchemaXml.includes(`SourceID="${SITE_SOURCE}"`)

/** The values the items have in the fields, as `site` keeps them. */
const valuesOf = (names: string[]) =>
  site.items.map(({ id, values }) => ({
    id,
    values: Object.fromEntries(
      names.filter((name) => name in values).map((name) => [name, values[name]])
    )
  }))

const REPLACED = [
  'GtSiteId',
  'GtProjectOwner',
  'GtProjectSupport',
  'GtStartDate',
  'GtIsProgram',
  'GtProjectServiceArea',
  'GtProjectPhase',
  'GtProjectTags',
  'GtProjectDocuments'
]

beforeEach(() => {
  // A project set up before it was shielded: the properties list has columns of its own, made
  // from the hub's content type, and the project site one site column of the hub's already.
  site.siteColumns = new Map([
    ['GtSiteId', hubSchema('GtSiteId', 'Text').replace(/\sSourceID="[^"]*"/, '')]
  ])
  site.fields = [
    listField(
      '<Field Type="Text" Name="Title" DisplayName="Tittel" ID="{fa564e0f-0c70-4ab9-b863-0177e6ddd247}"/>',
      'http://schemas.microsoft.com/sharepoint/v3'
    ),
    ...HUB_FIELDS.map(([name, type, options]) =>
      listField(hubSchema(name, type, options), LIST_SOURCE)
    ),
    listField(
      '<Field Type="Note" Name="TemplateParameters" DisplayName="TemplateParameters" ID="{e1f2a3b4-0000-4000-8000-0000000000ff}"/>',
      LIST_SOURCE
    )
  ]
  site.items = [
    { id: 1, values: { ...VALUES, TemplateParameters: '{}' } },
    { id: 2, values: { GtSiteId: 'site-2', GtProjectOwner: { user: 12 } } }
  ]
  site.files = new Map()
  site.refusedByList = new Set()
  site.refusesListColumns = false
  site.dropsWrites = new Set()
  site.missingFileStatus = 404
  site.refusesFiles = false
  site.hubSiteColumnsUnreadable = false
  site.pending = []
  did.log = []
  did.versions = 0
  did.jsomContexts = 0
  did.hubSiteColumnReads = 0
  did.backups = []
  did.recycled = []
  did.warnings = []
})

describe("ShieldedProjectService: replacing a list's own columns by site columns", () => {
  it("replaces each column of the list's own for a field of the content type by a site column of the project site, and gives every value back without a new version", async () => {
    const before = valuesOf(REPLACED)
    expect(await replace()).toEqual(REPLACED)
    for (const name of [
      ...REPLACED,
      'j25543a5815d485da9a5e0773ad762e9',
      'GtProjectTagsTaxHTField'
    ]) {
      expect([name, fromSiteColumn(name)]).toEqual([name, true])
    }
    expect(valuesOf(REPLACED)).toEqual(before)
    expect(did.versions).toBe(0)
    expect(did.warnings).toEqual([])
  })

  it("makes the site columns the project site lacks from the hub's, without what the hub's schema says of where it was read, and removes nothing before they are there", async () => {
    await replace()
    expect(did.log.filter((entry) => entry.startsWith('site column'))).toEqual(
      REPLACED.filter((name) => name !== 'GtSiteId').flatMap((name) => [
        ...(name === 'GtProjectPhase' ? ['site column j25543a5815d485da9a5e0773ad762e9'] : []),
        ...(name === 'GtProjectTags' ? ['site column GtProjectTagsTaxHTField'] : []),
        `site column ${name}`
      ])
    )
    const phase = did.log.slice(
      did.log.indexOf('site column j25543a5815d485da9a5e0773ad762e9'),
      did.log.indexOf('write GtProjectPhase 1') + 1
    )
    // SharePoint takes the hidden note along with its managed metadata column; the note's site
    // column goes into the list before the field's.
    expect(phase).toEqual([
      'site column j25543a5815d485da9a5e0773ad762e9',
      'site column GtProjectPhase',
      'remove GtProjectPhase',
      'remove j25543a5815d485da9a5e0773ad762e9',
      'add j25543a5815d485da9a5e0773ad762e9',
      'add GtProjectPhase',
      'write GtProjectPhase 1'
    ])
  })

  it('leaves the budget the content type hides, a lookup and what is not in the content type as they are, with their values', async () => {
    await replace()
    for (const name of ['GtBudgetTotal', 'GtParentProject', 'TemplateParameters']) {
      expect([name, fieldOf(name).SchemaXml.includes(`SourceID="${LIST_SOURCE}"`)]).toEqual([
        name,
        true
      ])
    }
    expect(site.items[0].values).toMatchObject({
      GtBudgetTotal: 1500000,
      GtParentProject: 3,
      TemplateParameters: '{}'
    })
  })

  it("backs up the columns' schemas and the items' values to the project site's assets before anything is changed, and removes the backup when every value is back", async () => {
    await replace()
    expect(did.log[0]).toBe('backup')
    const [backup] = did.backups
    expect(Object.keys(backup.columns)).toEqual(REPLACED)
    expect(backup.columns.GtProjectPhase.noteSchemaXml).toContain(
      'j25543a5815d485da9a5e0773ad762e9'
    )
    expect(backup.items).toEqual({
      1: expect.objectContaining({
        GtProjectOwner: { id: 7, name: 'Kari Nordmann' },
        GtProjectPhase: { termGuid: PHASE, label: 'Gjennomføre' },
        GtIsProgram: false
      }),
      2: { GtSiteId: 'site-2', GtProjectOwner: { id: 12, name: 'Ola Nordmann' } }
    })
    expect(did.recycled).toEqual([BACKUP])
    expect(site.files.size).toBe(0)
  })

  it("reads neither the hub's site columns nor any item of a list without columns of its own, as one shielded from the start, and changes nothing", async () => {
    site.fields = site.fields.map((field) => ({
      ...field,
      SchemaXml: field.SchemaXml.replace(`SourceID="${LIST_SOURCE}"`, `SourceID="${SITE_SOURCE}"`)
    }))
    expect(await replace()).toEqual([])
    expect(did.hubSiteColumnReads).toBe(0)
    expect(did.jsomContexts).toBe(0)
    expect(did.log).toEqual([])
  })

  it("changes nothing, and writes no backup, where only the budget and a lookup are the list's own", async () => {
    site.fields = site.fields.map((field) =>
      ['GtBudgetTotal', 'GtParentProject'].includes(field.InternalName)
        ? field
        : {
            ...field,
            SchemaXml: field.SchemaXml.replace(
              `SourceID="${LIST_SOURCE}"`,
              `SourceID="${SITE_SOURCE}"`
            )
          }
    )
    expect(await replace()).toEqual([])
    expect(did.log).toEqual([])
    expect(did.warnings).toEqual([])
  })

  it("leaves a column whose type in the list differs from the hub's, and says so", async () => {
    const owner = fieldOf('GtProjectOwner')
    owner.TypeAsString = 'Text'
    expect(await replace()).toEqual(REPLACED.filter((name) => name !== 'GtProjectOwner'))
    expect(fieldOf('GtProjectOwner').SchemaXml).toContain(`SourceID="${LIST_SOURCE}"`)
    expect(did.warnings).toHaveLength(1)
    expect(did.warnings[0]).toContain('[GtProjectOwner]')
    expect(did.warnings[0]).toContain('a Text column in the list, and a User column on the hub')
  })

  it('leaves a column SharePoint does not let go, says so, and replaces the others', async () => {
    fieldOf('j25543a5815d485da9a5e0773ad762e9').CanBeDeleted = false
    expect(await replace()).toEqual(REPLACED.filter((name) => name !== 'GtProjectPhase'))
    expect(fieldOf('GtProjectPhase').SchemaXml).toContain(`SourceID="${LIST_SOURCE}"`)
    expect(site.items[0].values.GtProjectPhase).toEqual({ term: PHASE })
    expect(did.warnings).toHaveLength(1)
    expect(did.warnings[0]).toContain('[j25543a5815d485da9a5e0773ad762e9]')
    expect(did.warnings[0]).toContain('[GtProjectPhase] stays')
  })

  it("gives a column its values back as the list's own when the list will not take the site column, and leaves the rest as they are", async () => {
    site.refusedByList = new Set(['GtProjectSupport'])
    const before = valuesOf(REPLACED)
    expect(await replace()).toEqual(['GtSiteId', 'GtProjectOwner'])
    expect(fieldOf('GtProjectSupport').SchemaXml).toContain(`SourceID="${LIST_SOURCE}"`)
    expect(fieldOf('GtProjectSupport').Title).toBe('GtProjectSupport (tittel)')
    for (const name of REPLACED.slice(3)) {
      expect([name, fieldOf(name).SchemaXml.includes(`SourceID="${LIST_SOURCE}"`)]).toEqual([
        name,
        true
      ])
    }
    expect(valuesOf(REPLACED)).toEqual(before)
    expect(did.warnings).toHaveLength(1)
    expect(did.warnings[0]).toContain('[GtProjectSupport]')
    expect(did.warnings[0]).toContain('Kolonnen kan ikke legges til')
    expect(did.warnings[0]).toContain('has its values again')
    // Every value is back: the backup goes.
    expect(did.recycled).toEqual([BACKUP])
  })

  it('keeps the backup, and names it, when a column can neither be replaced nor get its values back', async () => {
    site.refusedByList = new Set(['GtProjectPhase'])
    site.refusesListColumns = true
    expect(await replace()).toEqual(REPLACED.slice(0, 6))
    expect(fieldOf('GtProjectPhase')).toBeUndefined()
    expect(did.warnings).toHaveLength(1)
    expect(did.warnings[0]).toContain('[GtProjectPhase]')
    expect(did.warnings[0]).toContain(BACKUP)
    expect(did.recycled).toEqual([])
    const backup = JSON.parse(site.files.get(BACKUP))
    expect(backup.items[1].GtProjectPhase).toEqual({ termGuid: PHASE, label: 'Gjennomføre' })
  })

  it('stops, and keeps the backup, when SharePoint does not keep a value written back', async () => {
    site.dropsWrites = new Set(['GtStartDate'])
    expect(await replace()).toEqual(REPLACED.slice(0, 3))
    expect(fromSiteColumn('GtStartDate')).toBe(true)
    expect(fieldOf('GtIsProgram').SchemaXml).toContain(`SourceID="${LIST_SOURCE}"`)
    expect(did.warnings).toHaveLength(1)
    expect(did.warnings[0]).toContain('[GtStartDate] of item 1')
    expect(did.warnings[0]).toContain(BACKUP)
    expect(site.files.has(BACKUP)).toBe(true)
  })

  it('picks up where a setup that stopped midway left: adds a field it removed, writes the backed-up values into fields without one, and keeps a value set since', async () => {
    // The stopped setup backed up three columns. It removed the phase and did not add it again,
    // and replaced the owner and the start, but did not write their values back; the start has
    // been given a new one since.
    const stopped = {
      created: '2026-12-01T10:00:00.000Z',
      listId: LIST_ID,
      columns: Object.fromEntries(
        ['GtProjectOwner', 'GtStartDate', 'GtProjectPhase'].map((name) => [
          name,
          { type: fieldOf(name).TypeAsString, schemaXml: fieldOf(name).SchemaXml }
        ])
      ),
      items: {
        1: {
          GtProjectOwner: { id: 7, name: 'Kari Nordmann' },
          GtStartDate: '2026-01-04T23:00:00.000Z',
          GtProjectPhase: { termGuid: PHASE, label: 'Gjennomføre' }
        }
      }
    }
    site.files.set(BACKUP, JSON.stringify(stopped))
    site.fields = site.fields.filter(
      ({ InternalName }) =>
        !['GtProjectPhase', 'j25543a5815d485da9a5e0773ad762e9'].includes(InternalName)
    )
    for (const name of ['GtProjectOwner', 'GtStartDate']) {
      const field = fieldOf(name)
      field.SchemaXml = field.SchemaXml.replace(
        `SourceID="${LIST_SOURCE}"`,
        `SourceID="${SITE_SOURCE}"`
      )
      site.siteColumns.set(name, hubSchema(name, field.TypeAsString))
    }
    delete site.items[0].values.GtProjectOwner
    delete site.items[0].values.GtProjectPhase
    site.items[0].values.GtStartDate = '2026-02-01T23:00:00.000Z'
    site.items[1].values = { GtSiteId: 'site-2' }

    expect(await replace()).toEqual(
      REPLACED.filter((name) => !['GtProjectOwner', 'GtStartDate', 'GtProjectPhase'].includes(name))
    )
    expect(fromSiteColumn('GtProjectPhase')).toBe(true)
    expect(fromSiteColumn('j25543a5815d485da9a5e0773ad762e9')).toBe(true)
    expect(site.items[0].values).toMatchObject({
      GtProjectOwner: { user: 7 },
      GtProjectPhase: { term: PHASE },
      GtStartDate: '2026-02-01T23:00:00.000Z',
      GtProjectSupport: [{ user: 12 }, { user: 15 }]
    })
    // The second item had no owner in the backup, and gets none.
    expect(site.items[1].values).toEqual({ GtSiteId: 'site-2' })
    // The backup kept what the stopped setup had, with the other columns added.
    const [backup] = did.backups
    expect(backup.created).toBe('2026-12-01T10:00:00.000Z')
    expect(backup.items[1].GtStartDate).toBe('2026-01-04T23:00:00.000Z')
    expect(Object.keys(backup.columns)).toHaveLength(REPLACED.length)
    expect(did.recycled).toEqual([BACKUP])
    // The backup, with the start it had, goes to the recycle bin: the start set since is named.
    expect(did.warnings).toEqual([
      expect.stringContaining(
        `[GtStartDate] of item 1 in [${LIST}] kept the value set since a setup stopped midway`
      )
    ])
  })

  it('writes back the values set since a setup stopped before it replaced the columns, not those it backed up', async () => {
    // The stopped setup backed up the columns and stopped before it replaced any of them. The
    // owner and the start were changed since: written back from the backup when the setup ran
    // again, they were undone, and nothing said so.
    const stopped = {
      created: '2026-12-01T10:00:00.000Z',
      listId: LIST_ID,
      columns: Object.fromEntries(
        REPLACED.map((name) => [
          name,
          { type: fieldOf(name).TypeAsString, schemaXml: fieldOf(name).SchemaXml }
        ])
      ),
      items: {
        1: {
          GtProjectOwner: { id: 7, name: 'Kari Nordmann' },
          GtStartDate: '2026-01-04T23:00:00.000Z'
        }
      }
    }
    site.files.set(BACKUP, JSON.stringify(stopped))
    site.items[0].values.GtProjectOwner = { user: 15 }
    site.items[0].values.GtStartDate = '2026-02-01T23:00:00.000Z'

    expect(await replace()).toEqual(REPLACED)
    expect(site.items[0].values).toMatchObject({
      GtProjectOwner: { user: 15 },
      GtStartDate: '2026-02-01T23:00:00.000Z',
      GtProjectPhase: { term: PHASE }
    })
    // The backup was given the values set since before anything was changed.
    const [backup] = did.backups
    expect(backup.created).toBe('2026-12-01T10:00:00.000Z')
    expect(backup.items[1]).toMatchObject({
      GtProjectOwner: { id: 15, name: 'Per Hansen' },
      GtStartDate: '2026-02-01T23:00:00.000Z'
    })
    expect(did.log[0]).toBe('backup')
    expect(did.recycled).toEqual([BACKUP])
    expect(did.warnings).toEqual([])
  })

  it('leaves every column as it is when the backup cannot be written, and says so', async () => {
    site.refusesFiles = true
    expect(await replace()).toEqual([])
    expect(did.log).toEqual([])
    expect(did.warnings).toHaveLength(1)
    expect(did.warnings[0]).toContain('Ingen tilgang')
  })

  it('leaves every column as it is when it cannot tell whether a stopped setup left a backup', async () => {
    site.missingFileStatus = 403
    expect(await replace()).toEqual([])
    expect(did.log).toEqual([])
    expect(did.warnings).toHaveLength(1)
    expect(did.warnings[0]).toContain(BACKUP)
  })

  it("leaves every column as it is when the hub's site columns cannot be read: the project site's would be made from what the content type says of the fields", async () => {
    site.hubSiteColumnsUnreadable = true
    expect(await replace()).toEqual([])
    expect(did.log).toEqual([])
    expect(did.warnings.some((warning) => warning.includes(`[${LIST}]`))).toBe(true)
  })

  it('tells of each field as it replaces it', async () => {
    const progress: string[] = []
    await replace((field) => progress.push(field))
    expect(progress).toEqual(REPLACED.map((name) => `${name} (tittel)`))
  })
})
