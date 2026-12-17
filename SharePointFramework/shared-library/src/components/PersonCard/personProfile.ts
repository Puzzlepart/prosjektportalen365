import { pageContextInfo } from '../../util/pageContext'
import { IPersonProfile } from './types'

/**
 * The claims prefix of a member's login name in SharePoint Online.
 */
const MEMBER_CLAIM = 'i:0#.f|membership|'

/**
 * The profiles fetched, by login name in lower case: each person's once for the page's life, the
 * promise kept so that two cards opened at once share a request. Kept in memory only: a profile
 * is never written to the browser's storage.
 */
const profiles = new Map<string, Promise<IPersonProfile | undefined>>()

/**
 * The login name SharePoint's user profile service takes: a claims login as it is, and an e-mail
 * address as a member's login.
 *
 * @param emailOrLogin An e-mail address or a claims login
 */
export function toAccountName(emailOrLogin: string): string {
  const value = (emailOrLogin ?? '').trim()
  return value.includes('|') ? value : `${MEMBER_CLAIM}${value}`
}

/**
 * The e-mail address in an e-mail address or a claims login, where it has one.
 *
 * @param emailOrLogin An e-mail address or a claims login
 */
export function toEmail(emailOrLogin: string): string | undefined {
  const value = (emailOrLogin ?? '').split('|').pop()?.trim()
  return value?.includes('@') ? value : undefined
}

/**
 * The profile in the user profile service's answer, or undefined where it knows no such person.
 * It answers with the properties as a list of `Key` and `Value`: `odata=nometadata` gives the list
 * itself, `odata=verbose` puts it under `results`.
 *
 * @param data The answer of `PeopleManager/GetPropertiesFor`
 */
export function parseProfile(data: any): IPersonProfile | undefined {
  if (!data || data['odata.null'] || !data.AccountName) return undefined
  const list = Array.isArray(data.UserProfileProperties)
    ? data.UserProfileProperties
    : (data.UserProfileProperties?.results ?? [])
  const properties: Record<string, string> = {}
  for (const { Key, Value } of list) {
    if (Key && Value) properties[Key] = Value
  }
  return {
    displayName: data.DisplayName || properties.PreferredName,
    email: data.Email || properties.WorkEmail,
    jobTitle: data.Title || properties['SPS-JobTitle'],
    department: properties.Department || properties['SPS-Department'],
    workPhone: properties.WorkPhone,
    mobilePhone: properties.CellPhone,
    office: properties.Office || properties['SPS-Location'],
    profileUrl: data.PersonalUrl,
    managerAccount: properties.Manager
  }
}

/**
 * Reads a person's profile from SharePoint's user profile service, on the site the page is on, as
 * the user: it needs no permission of its own, and shows what SharePoint's people cards show.
 *
 * @param account The person's login name
 */
async function readProfile(account: string): Promise<IPersonProfile | undefined> {
  const webUrl = (pageContextInfo().webAbsoluteUrl ?? globalThis.location?.origin ?? '').replace(
    /\/+$/,
    ''
  )
  // An OData string: an apostrophe in the login is doubled.
  const literal = encodeURIComponent(`'${account.replace(/'/g, "''")}'`)
  const response = await fetch(
    `${webUrl}/_api/SP.UserProfiles.PeopleManager/GetPropertiesFor(accountName=@v)?@v=${literal}`,
    { headers: { Accept: 'application/json;odata=nometadata' }, credentials: 'same-origin' }
  )
  if (!response.ok) throw new Error(`GetPropertiesFor ${response.status}`)
  return parseProfile(await response.json())
}

/**
 * A person's profile, fetched the first time a card asks for it and kept for the page's life. A
 * list fetches none as it loads: only a card that opens does. A failed read is forgotten, so the
 * next opening tries again.
 *
 * @param emailOrLogin The person's e-mail address or login name
 */
export function fetchPersonProfile(emailOrLogin: string): Promise<IPersonProfile | undefined> {
  const account = toAccountName(emailOrLogin)
  const key = account.toLowerCase()
  let profile = profiles.get(key)
  if (!profile) {
    profile = readProfile(account).catch((error) => {
      profiles.delete(key)
      throw error
    })
    profiles.set(key, profile)
  }
  return profile
}

/**
 * Forgets every profile fetched (tests).
 */
export function clearPersonProfiles(): void {
  profiles.clear()
}
