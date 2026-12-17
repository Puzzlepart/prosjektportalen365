import { getSiteColumnSchema, IListFieldSchema, isHiddenByContentType } from './listFields'

/** A field of a list or a content type, with what it takes to replace a column of a list's own. */
export interface IColumnField extends IListFieldSchema {
  Id: string
  TypeAsString: string
  FromBaseType?: boolean
  ReadOnlyField?: boolean
  CanBeDeleted?: boolean
}

/** A site column, as much of it as it takes to make the same one on the project site. */
export type SiteColumn = Pick<IListFieldSchema, 'InternalName' | 'SchemaXml'>

/** The types whose values are read and written back when a column of a list's own is replaced. */
const REPLACEABLE_TYPES = [
  'Text',
  'Note',
  'Choice',
  'MultiChoice',
  'Number',
  'Currency',
  'Integer',
  'Boolean',
  'DateTime',
  'User',
  'UserMulti',
  'URL',
  'TaxonomyFieldType',
  'TaxonomyFieldTypeMulti'
]

/**
 * A field to make a site column of the project site, from the hub's site column of its name, and
 * for a managed metadata field the hub's site column for the hidden column that holds its values
 * as text.
 */
export interface ISiteColumnUnit {
  name: string
  siteColumnSchema: string
  note?: SiteColumn
}

/** A column of the list's own to replace by a site column of the project site. */
export interface IListColumnReplacement extends ISiteColumnUnit {
  /** The field, as the hub's content type has it. */
  field: IColumnField
  /** The list's own column. */
  listField: IColumnField
  /** The list's own column for the hidden note of a managed metadata field, if it has one. */
  listNote?: IColumnField
}

/** A column of the list's own that is left as it is, and why. */
export interface IListColumnLeft {
  field: IColumnField
  listField: IColumnField
  reason: 'type' | 'note'
}

/** A person, by the ID the project site has for the person, with the name for the backup's reader. */
export interface IUserColumnValue {
  id: number
  name: string
}

/** A term of a managed metadata field. */
export interface ITermColumnValue {
  termGuid: string
  label: string
}

/** A link and its description. */
export interface IUrlColumnValue {
  url: string
  description: string
}

/** A value as the backup keeps it: enough to write it back, and to compare it. */
export type ListColumnValue =
  | string
  | number
  | boolean
  | string[]
  | IUserColumnValue
  | IUserColumnValue[]
  | ITermColumnValue
  | ITermColumnValue[]
  | IUrlColumnValue

/** The backup of a list's columns, written before any of them is replaced. */
export interface IListColumnBackup {
  /** When the backup was made. */
  created: string
  /** The ID of the list. */
  listId: string
  /** The columns, by internal name: their type, and the schemas to make them again from. */
  columns: Record<string, { type: string; schemaXml: string; noteSchemaXml?: string }>
  /** The items' values, by the item's ID and the column's internal name. An empty value is left out. */
  items: Record<string, Record<string, ListColumnValue>>
}

/** The values of a list's items, by internal name, as they were read. */
export interface IItemValues {
  id: number
  values: Record<string, unknown>
}

/**
 * A GUID as it is compared: in lower case, without braces.
 *
 * @param id The GUID
 */
export function normalizeId(id: unknown): string {
  return `${id ?? ''}`.replace(/[{}]/g, '').trim().toLowerCase()
}

/**
 * The `Field` element of a schema, or nothing for a schema that cannot be read.
 *
 * @param schemaXml The field's schema
 */
function parseSchema(schemaXml: string): Element | undefined {
  if (!schemaXml) return undefined
  const { documentElement } = new DOMParser().parseFromString(schemaXml, 'text/xml')
  return documentElement?.nodeName === 'Field' ? documentElement : undefined
}

/**
 * An attribute of the `Field` element of a schema.
 *
 * @param schemaXml The field's schema
 * @param name Name of the attribute
 */
export function getSchemaAttribute(schemaXml: string, name: string): string | undefined {
  return parseSchema(schemaXml)?.getAttribute(name) ?? undefined
}

/**
 * Whether the field is a column of the list's own, made on the list: its schema names the list as
 * its source. A field added from a site column names the site, or SharePoint.
 *
 * @param field The field, as the list has it
 * @param listId The ID of the list
 */
export function isListColumn(field: Pick<IListFieldSchema, 'SchemaXml'>, listId: string): boolean {
  const source = getSchemaAttribute(field?.SchemaXml, 'SourceID')
  return !!source && !!listId && normalizeId(source) === normalizeId(listId)
}

/**
 * The ID of the hidden note column a managed metadata field keeps its values in as text, from the
 * field's `TextField` property.
 *
 * @param schemaXml The field's schema
 */
export function getTaxonomyNoteId(schemaXml: string): string | undefined {
  const properties = Array.from(parseSchema(schemaXml)?.getElementsByTagName('Property') ?? [])
  for (const property of properties) {
    const [name] = Array.from(property.getElementsByTagName('Name'))
    const [value] = Array.from(property.getElementsByTagName('Value'))
    if (name?.textContent === 'TextField' && value?.textContent) {
      return normalizeId(value.textContent)
    }
  }
  return undefined
}

/**
 * Whether the type is that of a managed metadata field.
 *
 * @param type The field's type
 */
export function isTaxonomyType(type: string): boolean {
  return type === 'TaxonomyFieldType' || type === 'TaxonomyFieldTypeMulti'
}

/**
 * What a field takes to be a site column of the project site: the schema of the hub's site column
 * of its name, and for a managed metadata field the hub's site column for its hidden note.
 *
 * @param field The field, as the hub's content type or a list has it
 * @param hubSiteColumns The hub's site columns
 */
export function getSiteColumnUnit(
  field: SiteColumn,
  hubSiteColumns: SiteColumn[]
): ISiteColumnUnit {
  const siteColumnSchema = getSiteColumnSchema(field, hubSiteColumns)
  const noteId = getTaxonomyNoteId(siteColumnSchema)
  const note = noteId
    ? (hubSiteColumns ?? []).find(
        (column) => normalizeId(getSchemaAttribute(column?.SchemaXml, 'ID')) === noteId
      )
    : undefined
  return { name: field.InternalName, siteColumnSchema, note }
}

/**
 * The columns a list has of its own for fields of the hub's content type, which search gives the
 * portfolio no values of, to replace by site columns of the project site. A field of a managed
 * metadata column's hidden note goes with that column. Left as they are, beside the fields the
 * list has from site columns already:
 *
 * - a field of the base content type, or one SharePoint gives its value itself;
 * - a lookup, which looks up in a list of the hub, and any other type whose values are not
 *   written back (`REPLACEABLE_TYPES`);
 * - a field the hub's content type hides in its forms, which stays the list's own, hidden as the
 *   content type has it, as `PortalDataService.syncList` keeps it for any project;
 * - a field whose type in the list differs from the hub's (`reason: 'type'`), and a managed
 *   metadata field the hub has no site column for the note of (`reason: 'note'`).
 *
 * @param hubFields The fields of the hub's content type
 * @param hubSiteColumns The hub's site columns
 * @param listFields The list's fields
 * @param listId The ID of the list
 */
export function getListColumnReplacements(
  hubFields: IColumnField[],
  hubSiteColumns: SiteColumn[],
  listFields: IColumnField[],
  listId: string
): { replacements: IListColumnReplacement[]; left: IListColumnLeft[] } {
  const byName = new Map((listFields ?? []).map((field) => [field.InternalName, field]))
  const byId = new Map((listFields ?? []).map((field) => [normalizeId(field.Id), field]))
  const notes = new Set(
    (hubFields ?? [])
      .filter((field) => isTaxonomyType(field.TypeAsString))
      .map((field) => getTaxonomyNoteId(getSiteColumnSchema(field, hubSiteColumns)))
      .filter(Boolean)
  )
  const replacements: IListColumnReplacement[] = []
  const left: IListColumnLeft[] = []
  for (const field of hubFields ?? []) {
    const listField = byName.get(field.InternalName)
    if (!listField || !isListColumn(listField, listId)) continue
    if (field.FromBaseType || field.ReadOnlyField || notes.has(normalizeId(field.Id))) continue
    if (!REPLACEABLE_TYPES.includes(field.TypeAsString)) continue
    if (isHiddenByContentType(field, hubSiteColumns)) continue
    if (listField.TypeAsString !== field.TypeAsString) {
      left.push({ field, listField, reason: 'type' })
      continue
    }
    const unit = getSiteColumnUnit(field, hubSiteColumns)
    let listNote: IColumnField
    if (isTaxonomyType(field.TypeAsString)) {
      if (!unit.note) {
        left.push({ field, listField, reason: 'note' })
        continue
      }
      listNote = byId.get(getTaxonomyNoteId(listField.SchemaXml))
    }
    replacements.push({ ...unit, field, listField, listNote })
  }
  return { replacements, left }
}

/**
 * Calls a JSOM value's getter, or reads the property of a value JSOM left as plain data.
 *
 * @param value The value
 * @param getter Name of the getter
 * @param property Name of the property
 */
function read(value: any, getter: string, property: string): any {
  return typeof value?.[getter] === 'function' ? value[getter]() : value?.[property]
}

/**
 * The values of a field that holds several: an array, a JSOM collection, or a collection JSOM left
 * as plain data.
 *
 * @param value The value
 */
function toArray(value: any): any[] {
  if (value == null) return []
  if (Array.isArray(value)) return value
  if (typeof value.getEnumerator === 'function') {
    const values = []
    const enumerator = value.getEnumerator()
    while (enumerator.moveNext()) values.push(enumerator.get_current())
    return values
  }
  if (Array.isArray(value._Child_Items_)) return value._Child_Items_
  return [value]
}

/** A person as JSOM reads it, by the ID the site has for the person. */
function toUser(value: any): IUserColumnValue | undefined {
  const id = Number(read(value, 'get_lookupId', 'LookupId'))
  return id > 0 ? { id, name: `${read(value, 'get_lookupValue', 'LookupValue') ?? ''}` } : undefined
}

/** A term as JSOM reads it, by its ID. */
function toTerm(value: any): ITermColumnValue | undefined {
  const termGuid = normalizeId(read(value, 'get_termGuid', 'TermGuid'))
  return termGuid ? { termGuid, label: `${read(value, 'get_label', 'Label') ?? ''}` } : undefined
}

/** The values, or nothing for none. */
function orNothing<T>(values: T[]): T[] | undefined {
  return values.length > 0 ? values : undefined
}

/**
 * A value as JSOM reads it from an item, as the backup keeps it, or nothing for an empty value.
 *
 * @param value The value
 * @param type The field's type
 */
export function toListColumnValue(value: unknown, type: string): ListColumnValue | undefined {
  if (value == null || value === '') return undefined
  switch (type) {
    case 'User':
      return toUser(value)
    case 'UserMulti':
      return orNothing(toArray(value).map(toUser).filter(Boolean))
    case 'TaxonomyFieldType':
      return toTerm(value)
    case 'TaxonomyFieldTypeMulti':
      return orNothing(toArray(value).map(toTerm).filter(Boolean))
    case 'URL': {
      const url = read(value, 'get_url', 'Url')
      return url
        ? { url, description: `${read(value, 'get_description', 'Description') ?? ''}` }
        : undefined
    }
    case 'DateTime': {
      const date = value instanceof Date ? value : new Date(value as string)
      return isNaN(date.getTime()) ? undefined : date.toISOString()
    }
    case 'MultiChoice':
      return orNothing(
        toArray(value)
          .map((choice) => `${choice}`)
          .filter((choice) => choice !== '')
      )
    default:
      return typeof value === 'object' ? undefined : (value as string | number | boolean)
  }
}

/**
 * A value in one line, to compare it: people by their ID, terms by theirs, a link by its address.
 *
 * @param value The value, as the backup keeps it
 * @param type The field's type
 */
export function getValueKey(value: ListColumnValue | undefined, type: string): string {
  if (value == null) return ''
  const values = (Array.isArray(value) ? value : [value]) as any[]
  switch (type) {
    case 'User':
    case 'UserMulti':
      return values.map(({ id }) => id).join(';')
    case 'TaxonomyFieldType':
    case 'TaxonomyFieldTypeMulti':
      return values.map(({ termGuid }) => normalizeId(termGuid)).join(';')
    case 'URL':
      return `${(value as IUrlColumnValue).url}`
    default:
      return values.map((part) => `${part}`).join(';')
  }
}

/**
 * Adds the columns to the backup that it does not have, with the items' values in them, and gives
 * the columns it has the values set since. A column the backup has was backed up by a run that
 * stopped midway, and is still the list's own: an item's value now goes in over the backed-up one,
 * which the run would otherwise write back over it, and where the item has none, the backup keeps
 * its value, as for a column that lost its values in the stopped run.
 *
 * @param backup The backup, changed here
 * @param replacements The columns to replace
 * @param items The items, with their values in those columns
 *
 * @returns The internal names of the columns added, or given values set since
 */
export function addToBackup(
  backup: IListColumnBackup,
  replacements: IListColumnReplacement[],
  items: IItemValues[]
): string[] {
  const changed: string[] = []
  for (const { field, listField, listNote } of replacements) {
    const name = field.InternalName
    const type = field.TypeAsString
    const isNew = !backup.columns[name]
    if (isNew) {
      backup.columns[name] = {
        type,
        schemaXml: listField.SchemaXml,
        ...(listNote ? { noteSchemaXml: listNote.SchemaXml } : {})
      }
    }
    let hasValuesSetSince = false
    for (const item of items ?? []) {
      const value = toListColumnValue(item.values[name], type)
      if (value === undefined) continue
      const key = `${item.id}`
      if (!isNew && getValueKey(backup.items[key]?.[name], type) === getValueKey(value, type)) {
        continue
      }
      backup.items[key] = { ...backup.items[key], [name]: value }
      if (!isNew) hasValuesSetSince = true
    }
    if (isNew || hasValuesSetSince) changed.push(name)
  }
  return changed
}

/**
 * The name of the file in the project site's assets a list's columns and values are backed up to
 * while its columns are replaced.
 *
 * @param listId The ID of the list
 */
export function getListColumnBackupFileName(listId: string): string {
  return `pp365-list-columns-${normalizeId(listId)}.json`
}
