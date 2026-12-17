import { IPersonCardPerson } from '../../PersonCard/types'

/**
 * What a person column reads from search: its managed property, the site column's internal name and
 * its data type.
 */
export interface IPersonSearchColumn {
  fieldName?: string
  internalName?: string
  dataType?: string
}

/**
 * The search property with a person column's e-mail addresses beside the names
 * (`<InternalName>OWSUSER`, which SharePoint makes for every person site column), for a person
 * column that reads another property: the overviews read people from a `RefinableString`, which
 * holds only the names, and a person's card needs the address to fetch the profile by. Undefined
 * for other columns, for a column without an internal name, and for one that reads `OWSUSER`
 * itself.
 *
 * @param column The column
 */
export function getPersonSearchProperty(column: IPersonSearchColumn): string | undefined {
  const type = String(column?.dataType ?? '').toLowerCase()
  if (type !== 'user' && type !== 'usermulti') return undefined
  if (!column.internalName || (column.fieldName ?? '').toUpperCase().includes('OWSUSER')) {
    return undefined
  }
  return `${column.internalName}OWSUSER`
}

/**
 * The search properties with the e-mail addresses of the person columns among `columns`, for a
 * list to select beside its columns' own: in the same request, so the list loads no more often.
 *
 * @param columns The list's columns
 */
export function getPersonSearchProperties(columns: IPersonSearchColumn[] = []): string[] {
  return columns.map(getPersonSearchProperty).filter((property): property is string => !!property)
}

/**
 * The people in a search value of the `OWSUSER` kind: «e-mail | name | …» for each person, several
 * people separated by a semicolon or a line break.
 *
 * @param value The value
 */
export function parseSearchPeople(value: unknown): IPersonCardPerson[] {
  if (typeof value !== 'string' || !value) return []
  return value
    .split(/;|\n/)
    .map((entry) => entry.split(' | ').map((part) => part.trim()))
    .filter(([email, name]) => !!email && !!name && email.includes('@'))
    .map(([email, name]) => ({ email, name }))
}
