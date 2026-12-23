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
  return toPersonSearchProperty(column.internalName)
}

/**
 * The property of a row that holds a person field's people with their e-mail addresses.
 *
 * @param internalName The field's internal name
 */
export function toPersonSearchProperty(internalName: string): string {
  return `${internalName}OWSUSER`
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
 * People as search gives them (`OWSUSER`), which `parseSearchPeople` reads back: how the read of a
 * SharePoint list keeps the e-mail addresses on its rows, beside the names, so the person cell
 * finds them the same way in every list. A person without an address is left out.
 *
 * @param people The people
 */
export function formatSearchPeople(people: IPersonCardPerson[]): string {
  return people
    .filter(({ email }) => !!email)
    .map(({ email, name }) => `${email} | ${name}`)
    .join(';')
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
