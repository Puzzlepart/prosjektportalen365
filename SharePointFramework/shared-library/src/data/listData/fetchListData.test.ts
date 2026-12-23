// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The term store is its own module, tested in `taxonomy`; here it
// answers the term sets a test gives it.
const termSets: Record<string, any[] | Error> = {}
jest.mock('../../taxonomy/termStore', () => ({
  getTermStore: () => ({
    sets: {
      getById: (id: string) => ({
        terms: {
          select: () => ({
            all: () =>
              new Promise((resolve) => {
                const terms = termSets[id]
                if (!terms || terms instanceof Error) throw terms ?? new Error('Not found')
                resolve(terms)
              })
          })
        }
      })
    }
  })
}))

import {
  getPersonSearchProperty,
  parseSearchPeople
} from '../../components/ItemColumn/UserColumn/personSearch'
import { IListColumn } from '../../types'
import { fetchListData, fetchSingleItem, transformListItem } from './fetchListData'
import { IListReadSources } from './types'

/**
 * The list read the dynamic list (and the idea module's overview) shows a list through: every row,
 * persons read in requests that stay under SharePoint's lookup threshold, terms named in the web's
 * language, the columns of the chosen view or of every visible field, named and sized by the
 * hub's column configuration, the fields for the item form and the views; and one row read again
 * after it was saved. SharePoint is stood in for by objects with the same chains PnPjs offers,
 * recording what each request selects.
 */

type Row = Record<string, any>

/** A field as SharePoint describes it. */
const field = (InternalName: string, Title: string, TypeAsString = 'Text', extra: Row = {}) => ({
  Id: `id-${InternalName}`,
  InternalName,
  Title,
  TypeAsString,
  ...extra
})

/**
 * A PnPjs query: the chain methods return the query, and calling it answers `result`, or fails
 * with what it throws.
 */
function query(result: () => any) {
  const q: any = jest.fn(() => new Promise((resolve) => resolve(result())))
  for (const method of ['select', 'expand', 'filter', 'orderBy']) q[method] = () => q
  return q
}

interface IListSetup {
  fields: Row[]
  rows: Row[]
  views?: Row[]
  viewFields?: Record<string, string[] | Error>
  taxonomyFields?: Row[]
  baseTemplate?: number
  configuration?: Row[] | Error
  portalConfigured?: boolean
}

/**
 * A list on a web, and what the read is given to read it with. `requests` records the select of
 * every items request; a person field's value is `{ Title }` only in a request that expands it.
 */
function setup(list: IListSetup) {
  const requests: string[][] = []
  const rowsFor = (select: string[], expand: string[], rows: Row[]) =>
    rows.map((row) => {
      const answered: Row = {}
      for (const [key, value] of Object.entries(row)) {
        const isPerson = value && typeof value === 'object' && 'Title' in value
        if (!isPerson || expand.includes(key)) answered[key] = value
      }
      if (!select.includes('*')) {
        for (const key of Object.keys(answered))
          if (key !== 'Id' && !expand.includes(key)) delete answered[key]
      }
      return answered
    })
  const items = {
    select: (...select: string[]) => ({
      expand: (...expand: string[]) => ({
        top: () => ({
          async *[Symbol.asyncIterator]() {
            requests.push(select)
            yield rowsFor(select, expand, list.rows)
          }
        })
      })
    }),
    getById: (id: number) => ({
      select: (...select: string[]) => ({
        expand:
          (...expand: string[]) =>
          () => {
            requests.push(select)
            return Promise.resolve(
              rowsFor(
                select,
                expand,
                list.rows.filter((row) => row.Id === id)
              )[0]
            )
          }
      })
    })
  }
  const views = query(
    () => list.views ?? [{ Id: 'v1', Title: 'Alle elementer', DefaultView: true }]
  )
  const viewFieldsOf = (key: string) =>
    query(() => {
      const names = list.viewFields?.[key]
      if (names instanceof Error) throw names
      return { ViewFields: { Items: names ?? [] } }
    })
  views.getById = viewFieldsOf
  views.getByTitle = viewFieldsOf
  const spList: any = query(() => ({
    Title: 'Risikoer',
    Id: 'list-1',
    BaseTemplate: list.baseTemplate ?? 100
  }))
  spList.views = views
  spList.fields = query(() => list.taxonomyFields ?? [])
  spList.items = items
  const web: any = { lists: { getByTitle: () => spList } }
  const portalDataService = {
    isConfigured: list.portalConfigured ?? true,
    getListFields: jest.fn(() => Promise.resolve(list.fields)),
    fetchProjectContentColumns: jest.fn(() =>
      list.configuration instanceof Error
        ? Promise.reject(list.configuration)
        : Promise.resolve(list.configuration ?? [])
    )
  }
  const sources = {
    web,
    portalDataService,
    termStoreWeb: query(() => ({ Language: 1044 }))
  } as unknown as IListReadSources
  return { sources, portalDataService, requests }
}

const FIELDS = [
  field('Title', 'Tittel'),
  field('GtStatus', 'Status', 'Choice'),
  field('GtCost', 'Kostnad', 'Currency'),
  field('GtOwner', 'Eier', 'User'),
  field('Attachments', 'Vedlegg', 'Attachments'),
  field('GtHidden', 'Skjult', 'Text', { ShowInEditForm: false })
]

const ROWS = [
  { Id: 1, Title: 'Alfa', GtStatus: 'Pågår', GtCost: 100, GtOwner: { Title: 'Ola' } },
  { Id: 2, Title: 'Bravo', GtStatus: 'Ferdig', GtCost: 50, GtOwner: { Title: 'Kari' } }
]

// The read puts `dataType` on the column, which `IListColumn` does not declare (the read itself
// writes and reads it through `any`).
const columnsOf = (data: { listColumns: IListColumn[] }) =>
  data.listColumns.map((c) => [c.fieldName, c.name, (c as any).dataType])

let warn: jest.SpyInstance
let error: jest.SpyInstance

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  error = jest.spyOn(console, 'error').mockImplementation(() => undefined)
  for (const key of Object.keys(termSets)) delete termSets[key]
})

afterEach(() => {
  warn.mockRestore()
  error.mockRestore()
})

describe('fetchListData', () => {
  it('gives no rows and no columns without a list name', async () => {
    const { sources, portalDataService } = setup({ fields: FIELDS, rows: ROWS })
    expect(await fetchListData({}, sources)).toEqual({ listItems: [], listColumns: [] })
    expect(portalDataService.getListFields).not.toHaveBeenCalled()
  })

  it('reads every row with a column per visible field, as the column configuration names them', async () => {
    const { sources } = setup({
      fields: FIELDS,
      rows: ROWS,
      viewFields: { v1: ['LinkTitle', 'GtStatus'] },
      configuration: [
        { internalName: 'GtStatus', name: 'Prosjektstatus', minWidth: 120, dataType: 'text' }
      ]
    })
    const data = await fetchListData({ listName: 'Risikoer' }, sources)
    expect(columnsOf(data)).toEqual([
      ['Title', 'Tittel', 'text'],
      ['GtStatus', 'Prosjektstatus', 'text'],
      ['GtCost', 'Kostnad', 'number'],
      ['GtOwner', 'Eier', 'user']
    ])
    expect(data.listColumns[1].minWidth).toBe(120)
    expect(data.listItems.map((row) => [row.Title, row.GtOwner])).toEqual([
      ['Alfa', 'Ola'],
      ['Bravo', 'Kari']
    ])
    // The default view shows the title (by its alias) and the status: the others start hidden.
    expect(data.autoHiddenViewColumns).toEqual(['GtCost', 'GtOwner'])
    expect(data.viewFieldNames).toEqual(['Title', 'GtStatus'])
    expect(data).toMatchObject({
      listTitle: 'Risikoer',
      listId: 'list-1',
      baseTemplate: 100,
      views: [{ id: 'v1', title: 'Alle elementer', isDefault: true }],
      siteIdFieldMissing: false
    })
    expect(data.fields.map((f) => f.internalName)).toEqual(FIELDS.map((f) => f.InternalName))
  })

  it("gives a person cell the addresses it finds the pictures and the cards by, whatever the column's name", async () => {
    const people = { Id: 1, Title: 'Alfa', GtOwner: { Title: 'Ola', EMail: 'ola@contoso.no' } }
    const { sources } = setup({
      fields: FIELDS,
      rows: [people],
      configuration: [{ internalName: 'GtOwner', name: 'Ansvarlig', dataType: 'user' }]
    })
    const { listColumns, listItems } = await fetchListData({ listName: 'Risikoer' }, sources)
    const owner = listColumns.find((column) => column.fieldName === 'GtOwner')
    expect(owner.name).toBe('Ansvarlig')
    const property = getPersonSearchProperty(owner as any)
    expect(parseSearchPeople(listItems[0][property])).toEqual([
      { name: 'Ola', email: 'ola@contoso.no' }
    ])
  })

  it("names the columns as the list's fields do when asked, keeping the configured width", async () => {
    const { sources } = setup({
      fields: FIELDS,
      rows: ROWS,
      configuration: [{ internalName: 'GtStatus', name: 'Prosjektstatus', minWidth: 120 }]
    })
    const data = await fetchListData(
      { listName: 'Risikoer', useProjectContentColumnNames: false },
      sources
    )
    expect(data.listColumns[1]).toMatchObject({ name: 'Status', minWidth: 120 })
  })

  it('shows the columns of the chosen view, by id or by title, in its order', async () => {
    const list = {
      fields: FIELDS,
      rows: ROWS,
      viewFields: { v2: ['GtCost', 'LinkTitle'], Mine: ['GtOwner'] }
    }
    const byId = await fetchListData(
      { listName: 'Risikoer', defaultViewId: 'v2' },
      setup(list).sources
    )
    expect(columnsOf(byId).map(([name]) => name)).toEqual(['GtCost', 'Title'])
    expect(byId.autoHiddenViewColumns).toEqual(['GtStatus', 'GtOwner'])
    expect(byId.viewFieldNames).toEqual(['GtCost', 'Title'])
    const byTitle = await fetchListData(
      { listName: 'Risikoer', viewName: 'Mine' },
      setup(list).sources
    )
    expect(columnsOf(byTitle).map(([name]) => name)).toEqual(['GtOwner'])
  })

  it('gives a column to a field the forms hide, or a read-only one, when the caller names it', async () => {
    const fields = [
      ...FIELDS,
      field('GtDecision', 'Beslutning', 'Choice', { ShowInEditForm: false }),
      field('Created', 'Opprettet', 'DateTime', { SchemaXml: '<Field ReadOnly="TRUE" />' })
    ]
    const list = { fields, rows: ROWS, viewFields: { v1: ['LinkTitle', 'GtDecision', 'Created'] } }
    const withoutThem = await fetchListData({ listName: 'Risikoer' }, setup(list).sources)
    expect(columnsOf(withoutThem).map(([name]) => name)).toEqual([
      'Title',
      'GtStatus',
      'GtCost',
      'GtOwner'
    ])
    const withThem = await fetchListData(
      { listName: 'Risikoer', alwaysShowFields: ['GtDecision', 'Created', 'GtMissing'] },
      setup(list).sources
    )
    expect(columnsOf(withThem).map(([name]) => name)).toEqual([
      'Title',
      'GtStatus',
      'GtCost',
      'GtOwner',
      'GtDecision',
      'Created'
    ])
    // The default view shows them, so they do not start hidden.
    expect(withThem.autoHiddenViewColumns).toEqual(['GtStatus', 'GtCost', 'GtOwner'])
    const row = await fetchSingleItem(
      { listName: 'Risikoer', alwaysShowFields: ['GtDecision'] },
      setup({ ...list, rows: [{ ...ROWS[0], GtDecision: 'Godkjent' }] }).sources,
      1
    )
    expect(row.GtDecision).toBe('Godkjent')
  })

  it('shows every visible field when the chosen view cannot be read', async () => {
    const { sources } = setup({
      fields: FIELDS,
      rows: ROWS,
      viewFields: { Mine: new Error('Not found') }
    })
    const data = await fetchListData({ listName: 'Risikoer', viewName: 'Mine' }, sources)
    expect(columnsOf(data).map(([name]) => name)).toEqual([
      'Title',
      'GtStatus',
      'GtCost',
      'GtOwner'
    ])
  })

  it('reads the persons in requests of at most eight, merged on the rows by id', async () => {
    const persons = Array.from({ length: 10 }, (_, i) => `GtPerson${i}`)
    const row = (Id: number) => ({
      Id,
      Title: `Rad ${Id}`,
      ...Object.fromEntries(persons.map((name) => [name, { Title: `${name} ${Id}` }]))
    })
    const { sources, requests } = setup({
      fields: [field('Title', 'Tittel'), ...persons.map((name) => field(name, name, 'User'))],
      rows: [row(1), row(2)]
    })
    const data = await fetchListData({ listName: 'Risikoer' }, sources)
    // The base request, then one per eight persons, each selecting the id and its persons.
    expect(requests.map((select) => select.length)).toEqual([7, 1 + 8 * 3, 1 + 2 * 3])
    expect(requests[1]).toContain('GtPerson7/EMail')
    expect(requests[2]).toEqual(expect.arrayContaining(['Id', 'GtPerson8/Id', 'GtPerson9/Title']))
    expect(data.listItems[1]).toMatchObject({ GtPerson0: 'GtPerson0 2', GtPerson9: 'GtPerson9 2' })
  })

  it("names the terms in the web's language, and leaves a term whose set cannot be read as it is", async () => {
    const term = (id: string, nb: string, en: string) => ({
      id,
      labels: [
        { name: en, languageTag: 'en-US', isDefault: true },
        { name: nb, languageTag: 'nb-NO', isDefault: false }
      ]
    })
    termSets['set-1'] = [
      term('t1', 'Gjennomføring', 'Execution'),
      term('t2', 'Avslutning', 'Closing')
    ]
    termSets['set-2'] = new Error('Access denied')
    const { sources } = setup({
      fields: [
        field('Title', 'Tittel'),
        field('GtPhase', 'Fase', 'TaxonomyFieldType'),
        field('GtPhases', 'Faser', 'TaxonomyFieldTypeMulti'),
        field('GtArea', 'Område', 'TaxonomyFieldType')
      ],
      taxonomyFields: [
        { InternalName: 'GtPhase', TermSetId: 'set-1' },
        { InternalName: 'GtPhases', TermSetId: 'set-1' },
        { InternalName: 'GtArea', TermSetId: 'set-2' }
      ],
      rows: [
        {
          Id: 1,
          Title: 'Alfa',
          GtPhase: { Label: 'Gammel', TermGuid: 't1' },
          GtPhases: [{ TermGuid: 't1' }, { TermGuid: 't2' }, { Label: 'Utgått', TermGuid: 'gone' }],
          GtArea: { Label: 'Helse', TermGuid: 'x9' }
        }
      ]
    })
    const [row] = (await fetchListData({ listName: 'Risikoer' }, sources)).listItems
    // A term the set no longer has keeps the label SharePoint stored with the value.
    expect(row).toMatchObject({
      GtPhase: 'Gjennomføring',
      GtPhases: 'Gjennomføring;Avslutning;Utgått'
    })
    expect(row.GtArea).toEqual({ Label: 'Helse', TermGuid: 'x9' })
  })

  it("keeps only the site's rows, and says so when the list lacks the site fields", async () => {
    const siteFields = [field('GtSiteId', 'Område-ID'), field('GtSiteTitle', 'Område')]
    const rows = [
      { Id: 1, Title: 'Alfa', GtSiteId: 'site-a', GtSiteTitle: 'A' },
      { Id: 2, Title: 'Bravo', GtSiteId: 'site-b', GtSiteTitle: 'B' }
    ]
    const options = { listName: 'Risikoer', useSiteIdFiltering: true, siteId: 'site-b' }
    const filtered = await fetchListData(
      options,
      setup({ fields: [field('Title', 'Tittel'), ...siteFields], rows }).sources
    )
    expect(filtered.listItems.map((row) => row.Title)).toEqual(['Bravo'])
    expect(filtered.siteIdFieldMissing).toBe(false)
    const missing = await fetchListData(
      options,
      setup({ fields: [field('Title', 'Tittel')], rows }).sources
    )
    expect(missing.listItems).toHaveLength(2)
    expect(missing.siteIdFieldMissing).toBe(true)
  })

  it('reads without the column configuration when the portal is not configured or fails', async () => {
    const notConfigured = setup({ fields: FIELDS, rows: ROWS, portalConfigured: false })
    const data = await fetchListData({ listName: 'Risikoer' }, notConfigured.sources)
    expect(notConfigured.portalDataService.fetchProjectContentColumns).not.toHaveBeenCalled()
    expect(data.listColumns[1].name).toBe('Status')
    const failing = setup({ fields: FIELDS, rows: ROWS, configuration: new Error('403') })
    expect(
      (await fetchListData({ listName: 'Risikoer' }, failing.sources)).listColumns
    ).toHaveLength(4)
  })

  it('fails when the list cannot be read', async () => {
    const { sources, portalDataService } = setup({ fields: FIELDS, rows: ROWS })
    portalDataService.getListFields.mockRejectedValueOnce(new Error('List does not exist'))
    await expect(fetchListData({ listName: 'Risikoer' }, sources)).rejects.toThrow(
      'List does not exist'
    )
  })
})

describe('fetchSingleItem', () => {
  it("reads one row as the list read does, with the list's columns", async () => {
    const { sources, portalDataService } = setup({ fields: FIELDS, rows: ROWS })
    const { listColumns } = await fetchListData({ listName: 'Risikoer' }, sources)
    portalDataService.fetchProjectContentColumns.mockClear()
    const row = await fetchSingleItem({ listName: 'Risikoer' }, sources, 2, listColumns)
    expect(row).toMatchObject({ Id: 2, Title: 'Bravo', GtOwner: 'Kari' })
    expect(portalDataService.fetchProjectContentColumns).not.toHaveBeenCalled()
  })

  it('reads the columns itself when it is given none', async () => {
    const { sources, portalDataService } = setup({
      fields: FIELDS,
      rows: ROWS,
      configuration: [{ internalName: 'GtStatus', name: 'Prosjektstatus' }]
    })
    const row = await fetchSingleItem({ listName: 'Risikoer' }, sources, 1)
    expect(row).toMatchObject({ Title: 'Alfa', GtStatus: 'Pågår', GtOwner: 'Ola' })
    expect(portalDataService.fetchProjectContentColumns).toHaveBeenCalledTimes(1)
  })

  it('fails without a list name', async () => {
    const { sources } = setup({ fields: FIELDS, rows: ROWS })
    await expect(fetchSingleItem({}, sources, 1)).rejects.toThrow('List name is required')
  })
})

describe('transformListItem', () => {
  it('shows a person or a lookup by its title, and several values joined, with the addresses of people beside the names', () => {
    const row = transformListItem(
      {
        Title: 'Alfa',
        Author: { Title: 'Kari', EMail: 'kari@contoso.no' },
        Editor: { Title: 'Systemkonto', EMail: '' },
        GtMembers: [
          { Title: 'Ola', EMail: 'ola@contoso.no' },
          { Title: 'Per', EMail: null }
        ],
        GtProject: { Title: 'Prosjekt A' },
        GtTags: ['Rød', 'Grønn']
      },
      [],
      new Map()
    )
    expect(row).toEqual({
      Title: 'Alfa',
      Author: 'Kari',
      AuthorOWSUSER: 'kari@contoso.no | Kari',
      Editor: 'Systemkonto',
      GtMembers: 'Ola;Per',
      GtMembersOWSUSER: 'ola@contoso.no | Ola',
      GtProject: 'Prosjekt A',
      GtTags: 'Rød, Grønn'
    })
  })
})
