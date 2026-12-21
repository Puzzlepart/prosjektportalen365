import {
  addToBackup,
  getListColumnBackupFileName,
  getListColumnReplacements,
  getSiteColumnUnit,
  getTaxonomyNoteId,
  getValueKey,
  IColumnField,
  IListColumnBackup,
  isListColumn,
  toListColumnValue
} from './listColumns'

const LIST_ID = '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f'
const HUB_WEB = '{c176320f-7d06-4df5-810f-b1a6288c6a73}'
const PROJECT_WEB = '{0b9e1d2c-3f4a-4b5c-8d6e-7f8a9b0c1d2e}'
const PHASE_NOTE = 'b8f3c2a1-0d4e-4f5a-9b6c-7d8e9f0a1b2c'

/** A GUID of its own for each field name. */
const ids: Record<string, string> = {}
const idOf = (name: string) =>
  (ids[name] =
    ids[name] ?? `a0000000-0000-4000-8000-${String(Object.keys(ids).length + 1).padStart(12, '0')}`)

/** The `TextField` property a managed metadata field names its hidden note column with. */
const textField = (noteId: string) =>
  `<Customization><ArrayOfProperty><Property><Name>SspId</Name><Value xmlns:q1="http://www.w3.org/2001/XMLSchema" p4:type="q1:string" xmlns:p4="http://www.w3.org/2001/XMLSchema-instance">d2c4b6a8-0000-4000-8000-000000000001</Value></Property><Property><Name>TextField</Name><Value xmlns:q6="http://www.w3.org/2001/XMLSchema" p4:type="q6:string" xmlns:p4="http://www.w3.org/2001/XMLSchema-instance">{${noteId}}</Value></Property></ArrayOfProperty></Customization>`

/**
 * A field read from `source`: the list (`SourceID` is the list's ID), the hub, or the project
 * site; `extra` is what else its schema says.
 */
function field(
  name: string,
  type = 'Text',
  {
    source = `{${LIST_ID}}`,
    extra = '',
    noteId = undefined as string | undefined,
    id = idOf(name)
  } = {}
): IColumnField {
  return {
    Id: id,
    InternalName: name,
    Title: `${name} (tittel)`,
    TypeAsString: type,
    SchemaXml: `<Field Type="${type}" Name="${name}" StaticName="${name}" DisplayName="${name} (tittel)" ID="{${id}}" SourceID="${source}" ${extra}>${noteId ? textField(noteId) : ''}</Field>`
  }
}

const hubField = (name: string, type = 'Text', extra = '', noteId?: string) =>
  field(name, type, { source: HUB_WEB, extra, noteId })

describe('isListColumn', () => {
  it("is a column of the list's own when its schema names the list as its source, written in any case, with or without braces", () => {
    expect(isListColumn(field('GtSiteId'), LIST_ID)).toBe(true)
    expect(isListColumn(field('GtSiteId'), `{${LIST_ID.toUpperCase()}}`)).toBe(true)
  })

  it('is not for a field added from a site column, which names the site or SharePoint, nor for a schema it cannot read', () => {
    expect(isListColumn(field('GtSiteId', 'Text', { source: PROJECT_WEB }), LIST_ID)).toBe(false)
    expect(
      isListColumn(
        field('Title', 'Text', { source: 'http://schemas.microsoft.com/sharepoint/v3' }),
        LIST_ID
      )
    ).toBe(false)
    expect(isListColumn({ SchemaXml: '<Field' }, LIST_ID)).toBe(false)
    expect(isListColumn({ SchemaXml: undefined }, LIST_ID)).toBe(false)
  })
})

describe('getTaxonomyNoteId', () => {
  it("reads the ID of a managed metadata field's hidden note column from its TextField property, in lower case and without braces", () => {
    const { SchemaXml } = field('GtProjectPhase', 'TaxonomyFieldType', {
      noteId: PHASE_NOTE.toUpperCase()
    })
    expect(getTaxonomyNoteId(SchemaXml)).toBe(PHASE_NOTE)
  })

  it('is nothing for another field, and for a schema it cannot read', () => {
    expect(getTaxonomyNoteId(field('GtSiteId').SchemaXml)).toBeUndefined()
    expect(getTaxonomyNoteId('<Field Type="TaxonomyFieldType"')).toBeUndefined()
  })
})

describe('getListColumnReplacements', () => {
  const phase = hubField('GtProjectPhase', 'TaxonomyFieldType', '', PHASE_NOTE)
  const phaseNote = field('j25543a5815d485da9a5e0773ad762e9', 'Note', {
    source: HUB_WEB,
    extra: 'Hidden="TRUE"',
    id: PHASE_NOTE
  })
  /** The hub's project content type, as it says of its fields. */
  const hubFields: IColumnField[] = [
    { ...hubField('Title'), FromBaseType: true },
    hubField('GtSiteId'),
    hubField('GtProjectOwner', 'User'),
    phase,
    phaseNote,
    // The content type hides the budget in its forms, and a status report fills it in.
    hubField('GtBudgetTotal', 'Currency', 'Hidden="TRUE"'),
    hubField('GtParentProject', 'Lookup'),
    { ...hubField('GtCalculated', 'Calculated'), ReadOnlyField: true },
    { ...hubField('GtReadOnly'), ReadOnlyField: true },
    { ...hubField('GtFromBase'), FromBaseType: true },
    hubField('GtProjectNumber', 'Number'),
    hubField('GtProjectGoals', 'Note'),
    hubField('GtProjectLocation', 'Geolocation')
  ]
  /** The hub's site columns: the budget is not hidden itself. */
  const hubSiteColumns = [
    ...hubFields.filter(({ InternalName }) => InternalName !== 'GtBudgetTotal'),
    hubField('GtBudgetTotal', 'Currency', 'Description="Hubens områdekolonne"')
  ]
  /** The list's own columns, made from the hub's content type when the project was set up. */
  const listFields: IColumnField[] = [
    field('Title', 'Text', { source: 'http://schemas.microsoft.com/sharepoint/v3' }),
    field('GtSiteId'),
    field('GtProjectOwner', 'User'),
    field('GtProjectPhase', 'TaxonomyFieldType', { noteId: PHASE_NOTE }),
    field('j25543a5815d485da9a5e0773ad762e9', 'Note', { extra: 'Hidden="TRUE"', id: PHASE_NOTE }),
    field('GtBudgetTotal', 'Currency', { extra: 'Hidden="TRUE"' }),
    field('GtParentProject', 'Lookup'),
    field('GtCalculated', 'Calculated'),
    field('GtReadOnly'),
    field('GtFromBase'),
    // Made by hand on the project, as text.
    field('GtProjectNumber', 'Text'),
    // From a site column already.
    field('GtProjectGoals', 'Note', { source: PROJECT_WEB }),
    field('GtProjectLocation', 'Geolocation')
  ]

  it("replaces the list's own columns for fields of the content type, from the hub's site columns, with a managed metadata column's note along with it", () => {
    const { replacements } = getListColumnReplacements(
      hubFields,
      hubSiteColumns,
      listFields,
      LIST_ID
    )
    expect(replacements.map(({ name }) => name)).toEqual([
      'GtSiteId',
      'GtProjectOwner',
      'GtProjectPhase'
    ])
    const [, owner, replacedPhase] = replacements
    expect(owner.listField).toBe(listFields[2])
    expect(owner.note).toBeUndefined()
    expect(replacedPhase.siteColumnSchema).toBe(phase.SchemaXml)
    expect(replacedPhase.note).toBe(phaseNote)
    expect(replacedPhase.listNote).toBe(listFields[4])
  })

  it("leaves the base content type's fields, read-only ones, lookups, types it does not write back, a field the content type hides, and fields from site columns, and names a field whose type differs from the hub's", () => {
    const { replacements, left } = getListColumnReplacements(
      hubFields,
      hubSiteColumns,
      listFields,
      LIST_ID
    )
    const names = replacements.map(({ name }) => name)
    for (const name of [
      'Title',
      'GtBudgetTotal',
      'GtParentProject',
      'GtCalculated',
      'GtReadOnly',
      'GtFromBase',
      'GtProjectGoals',
      'GtProjectLocation',
      'j25543a5815d485da9a5e0773ad762e9'
    ]) {
      expect(names).not.toContain(name)
    }
    expect(left.map(({ field: { InternalName }, reason }) => [InternalName, reason])).toEqual([
      ['GtProjectNumber', 'type']
    ])
  })

  it('leaves a managed metadata column the hub has no site column for the note of, and says why', () => {
    const { replacements, left } = getListColumnReplacements(
      hubFields,
      hubSiteColumns.filter(({ InternalName }) => InternalName !== phaseNote.InternalName),
      listFields,
      LIST_ID
    )
    expect(replacements.map(({ name }) => name)).not.toContain('GtProjectPhase')
    expect(
      left.map(({ field: { InternalName }, reason }) => [InternalName, reason])
    ).toContainEqual(['GtProjectPhase', 'note'])
  })

  it('replaces nothing in a list made from site columns, as one shielded from the start', () => {
    // The budget stays the list's own there too: the content type hides it.
    const fromSiteColumns = listFields.map((listField) =>
      listField.InternalName === 'GtBudgetTotal'
        ? listField
        : field(listField.InternalName, listField.TypeAsString, { source: PROJECT_WEB })
    )
    expect(getListColumnReplacements(hubFields, hubSiteColumns, fromSiteColumns, LIST_ID)).toEqual({
      replacements: [],
      left: []
    })
  })
})

describe('getSiteColumnUnit', () => {
  it("takes the hub's site column of the name, and the note of a managed metadata field", () => {
    const own = field('GtProjectPhase', 'TaxonomyFieldType', { noteId: PHASE_NOTE })
    const hubPhase = hubField('GtProjectPhase', 'TaxonomyFieldType', '', PHASE_NOTE)
    const note = field('j25543a5815d485da9a5e0773ad762e9', 'Note', {
      source: HUB_WEB,
      id: PHASE_NOTE
    })
    expect(getSiteColumnUnit(own, [hubPhase, note])).toEqual({
      name: 'GtProjectPhase',
      siteColumnSchema: hubPhase.SchemaXml,
      note
    })
    expect(getSiteColumnUnit(field('GtSiteId'), [])).toEqual({
      name: 'GtSiteId',
      siteColumnSchema: field('GtSiteId').SchemaXml,
      note: undefined
    })
  })
})

describe('toListColumnValue', () => {
  /** What JSOM reads: objects with getters. */
  const user = (id: number, name: string) => ({
    get_lookupId: () => id,
    get_lookupValue: () => name
  })
  const term = (guid: string, label: string) => ({
    get_termGuid: () => guid,
    get_label: () => label
  })
  const collection = (values: unknown[]) => ({
    getEnumerator: () => {
      let index = -1
      return { moveNext: () => ++index < values.length, get_current: () => values[index] }
    }
  })

  it('keeps people by the ID the site has for them, terms by theirs, links, dates in UTC and choices', () => {
    expect(toListColumnValue(user(7, 'Kari Nordmann'), 'User')).toEqual({
      id: 7,
      name: 'Kari Nordmann'
    })
    expect(toListColumnValue([user(7, 'Kari'), user(12, 'Ola')], 'UserMulti')).toEqual([
      { id: 7, name: 'Kari' },
      { id: 12, name: 'Ola' }
    ])
    expect(
      toListColumnValue(
        term('{A1B2C3D4-0000-4000-8000-000000000001}', 'Gjennomføre'),
        'TaxonomyFieldType'
      )
    ).toEqual({ termGuid: 'a1b2c3d4-0000-4000-8000-000000000001', label: 'Gjennomføre' })
    expect(
      toListColumnValue(
        collection([term('a1', 'Helse'), term('b2', 'Skole')]),
        'TaxonomyFieldTypeMulti'
      )
    ).toEqual([
      { termGuid: 'a1', label: 'Helse' },
      { termGuid: 'b2', label: 'Skole' }
    ])
    expect(
      toListColumnValue(
        { get_url: () => 'https://contoso.no', get_description: () => 'Contoso' },
        'URL'
      )
    ).toEqual({ url: 'https://contoso.no', description: 'Contoso' })
    expect(toListColumnValue(new Date(Date.UTC(2026, 11, 8, 23, 0)), 'DateTime')).toBe(
      '2026-12-08T23:00:00.000Z'
    )
    expect(toListColumnValue(['Helse', 'Skole'], 'MultiChoice')).toEqual(['Helse', 'Skole'])
  })

  it('reads the values JSOM leaves as plain data too', () => {
    expect(toListColumnValue({ LookupId: 7, LookupValue: 'Kari' }, 'User')).toEqual({
      id: 7,
      name: 'Kari'
    })
    expect(
      toListColumnValue(
        { _Child_Items_: [{ TermGuid: 'A1', Label: 'Helse' }] },
        'TaxonomyFieldTypeMulti'
      )
    ).toEqual([{ termGuid: 'a1', label: 'Helse' }])
    expect(toListColumnValue('2026-12-08T23:00:00Z', 'DateTime')).toBe('2026-12-08T23:00:00.000Z')
  })

  it('keeps nothing for an empty value, and keeps zero and no as values', () => {
    for (const [value, type] of [
      [null, 'Text'],
      [undefined, 'Note'],
      ['', 'Choice'],
      [[], 'UserMulti'],
      [collection([]), 'TaxonomyFieldTypeMulti'],
      [user(0, ''), 'User'],
      [{ get_url: () => '' }, 'URL'],
      ['ikke en dato', 'DateTime'],
      [{ annet: true }, 'Text']
    ] as [unknown, string][]) {
      expect(toListColumnValue(value, type)).toBeUndefined()
    }
    expect(toListColumnValue(0, 'Number')).toBe(0)
    expect(toListColumnValue(false, 'Boolean')).toBe(false)
  })
})

describe('getValueKey', () => {
  it('compares people by their ID, terms by theirs in lower case, and a link by its address', () => {
    expect(getValueKey({ id: 7, name: 'Kari' }, 'User')).toBe(
      getValueKey({ id: 7, name: 'K' }, 'User')
    )
    expect(
      getValueKey(
        [
          { id: 7, name: 'Kari' },
          { id: 12, name: 'Ola' }
        ],
        'UserMulti'
      )
    ).toBe('7;12')
    expect(getValueKey({ termGuid: 'A1', label: 'Helse' }, 'TaxonomyFieldType')).toBe('a1')
    expect(getValueKey({ url: 'https://contoso.no', description: 'x' }, 'URL')).toBe(
      'https://contoso.no'
    )
    expect(getValueKey(['Helse', 'Skole'], 'MultiChoice')).toBe('Helse;Skole')
    expect(getValueKey(false, 'Boolean')).toBe('false')
    expect(getValueKey(undefined, 'Text')).toBe('')
  })
})

describe('addToBackup', () => {
  const replacement = (name: string, type: string, noteSchemaXml?: string) => ({
    name,
    siteColumnSchema: '',
    field: hubField(name, type),
    listField: field(name, type),
    ...(noteSchemaXml
      ? { listNote: { ...field(`${name}Note`, 'Note'), SchemaXml: noteSchemaXml } }
      : {})
  })

  it("adds the columns' schemas and the items' values, and leaves empty values out", () => {
    const backup: IListColumnBackup = { created: '', listId: LIST_ID, columns: {}, items: {} }
    const added = addToBackup(
      backup,
      [
        replacement('GtProjectOwner', 'User'),
        replacement('GtProjectPhase', 'TaxonomyFieldType', '<Field Name="Note"/>')
      ],
      [
        {
          id: 1,
          values: {
            GtProjectOwner: { get_lookupId: () => 7, get_lookupValue: () => 'Kari' },
            GtProjectPhase: { get_termGuid: () => 'a1', get_label: () => 'Gjennomføre' }
          }
        },
        { id: 2, values: { GtProjectOwner: null, GtProjectPhase: null } }
      ]
    )
    expect(added).toEqual(['GtProjectOwner', 'GtProjectPhase'])
    expect(backup.columns).toEqual({
      GtProjectOwner: { type: 'User', schemaXml: field('GtProjectOwner', 'User').SchemaXml },
      GtProjectPhase: {
        type: 'TaxonomyFieldType',
        schemaXml: field('GtProjectPhase', 'TaxonomyFieldType').SchemaXml,
        noteSchemaXml: '<Field Name="Note"/>'
      }
    })
    expect(backup.items).toEqual({
      1: {
        GtProjectOwner: { id: 7, name: 'Kari' },
        GtProjectPhase: { termGuid: 'a1', label: 'Gjennomføre' }
      }
    })
  })

  it('keeps what a backup of a setup that stopped midway holds of a column, and adds only what it lacks', () => {
    const backup: IListColumnBackup = {
      created: '2026-12-01T10:00:00.000Z',
      listId: LIST_ID,
      columns: { GtProjectOwner: { type: 'User', schemaXml: '<Field Name="GtProjectOwner"/>' } },
      items: { 1: { GtProjectOwner: { id: 7, name: 'Kari' } } }
    }
    // The column is empty now: the stopped setup removed it before it wrote the values back.
    const added = addToBackup(
      backup,
      [replacement('GtProjectOwner', 'User'), replacement('GtSiteId', 'Text')],
      [{ id: 1, values: { GtProjectOwner: null, GtSiteId: 'site-2' } }]
    )
    expect(added).toEqual(['GtSiteId'])
    expect(backup.columns.GtProjectOwner.schemaXml).toBe('<Field Name="GtProjectOwner"/>')
    expect(backup.items).toEqual({
      1: { GtProjectOwner: { id: 7, name: 'Kari' }, GtSiteId: 'site-2' }
    })
  })

  it('gives a column the backup has the values set since the setup stopped, and keeps its own where an item has none', () => {
    // The setup stopped before it replaced the column, and item 1 got a new owner since. The
    // backed-up owner, written back over it when the setup ran again, undid that change.
    const backup: IListColumnBackup = {
      created: '2026-12-01T10:00:00.000Z',
      listId: LIST_ID,
      columns: { GtProjectOwner: { type: 'User', schemaXml: '<Field Name="GtProjectOwner"/>' } },
      items: {
        1: { GtProjectOwner: { id: 7, name: 'Kari' } },
        2: { GtProjectOwner: { id: 9, name: 'Ola' } },
        3: { GtProjectOwner: { id: 15, name: 'Per' } }
      }
    }
    const changed = addToBackup(
      backup,
      [replacement('GtProjectOwner', 'User')],
      [
        {
          id: 1,
          values: { GtProjectOwner: { get_lookupId: () => 12, get_lookupValue: () => 'Lise' } }
        },
        { id: 2, values: { GtProjectOwner: null } },
        {
          id: 3,
          values: { GtProjectOwner: { get_lookupId: () => 15, get_lookupValue: () => 'Per' } }
        }
      ]
    )
    expect(changed).toEqual(['GtProjectOwner'])
    expect(backup.items).toEqual({
      1: { GtProjectOwner: { id: 12, name: 'Lise' } },
      2: { GtProjectOwner: { id: 9, name: 'Ola' } },
      3: { GtProjectOwner: { id: 15, name: 'Per' } }
    })
  })

  it('names no column when the items have the values the backup holds', () => {
    const backup: IListColumnBackup = {
      created: '2026-12-01T10:00:00.000Z',
      listId: LIST_ID,
      columns: { GtProjectOwner: { type: 'User', schemaXml: '<Field Name="GtProjectOwner"/>' } },
      items: { 1: { GtProjectOwner: { id: 7, name: 'Kari' } } }
    }
    expect(
      addToBackup(
        backup,
        [replacement('GtProjectOwner', 'User')],
        [
          {
            id: 1,
            values: { GtProjectOwner: { get_lookupId: () => 7, get_lookupValue: () => 'Kari' } }
          }
        ]
      )
    ).toEqual([])
  })
})

describe('getListColumnBackupFileName', () => {
  it("names the file after the list's ID", () => {
    expect(getListColumnBackupFileName(`{${LIST_ID.toUpperCase()}}`)).toBe(
      `pp365-list-columns-${LIST_ID}.json`
    )
  })
})
