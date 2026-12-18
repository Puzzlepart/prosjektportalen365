import { setPageContextInfo } from '../../util/pageContext'
import {
  clearPersonProfiles,
  fetchPersonProfile,
  parseProfile,
  toAccountName,
  toEmail
} from './personProfile'

/**
 * A person's profile from SharePoint's user profile service: asked for by a member's login, read
 * from either of the service's answers, fetched once per person and page, and forgotten when the
 * read fails so that the next card tries again.
 */
beforeEach(() => {
  clearPersonProfiles()
  setPageContextInfo({ webAbsoluteUrl: 'https://contoso.sharepoint.com/sites/hub' })
})

afterEach(() => setPageContextInfo(undefined))

describe('toAccountName and toEmail', () => {
  it("asks for an e-mail address as a member's login, and keeps a login as it is", () => {
    expect(toAccountName('kari@contoso.no')).toBe('i:0#.f|membership|kari@contoso.no')
    expect(toAccountName(' i:0#.f|membership|kari@contoso.no ')).toBe(
      'i:0#.f|membership|kari@contoso.no'
    )
  })

  it('finds the e-mail address in a login, and none in a name', () => {
    expect(toEmail('i:0#.f|membership|kari@contoso.no')).toBe('kari@contoso.no')
    expect(toEmail('kari@contoso.no')).toBe('kari@contoso.no')
    expect(toEmail('Kari Hansen')).toBeUndefined()
  })
})

describe('parseProfile', () => {
  it('reads the properties as a list (nometadata) or under results (verbose)', () => {
    const answer = {
      AccountName: 'i:0#.f|membership|kari@contoso.no',
      DisplayName: 'Kari Hansen',
      Email: 'kari@contoso.no',
      Title: 'Seniorrådgiver',
      PersonalUrl: 'https://contoso-my.sharepoint.com/Person.aspx?user=kari'
    }
    const properties = [
      { Key: 'Department', Value: 'Digitalisering' },
      { Key: 'WorkPhone', Value: '22 00 00 00' },
      { Key: 'CellPhone', Value: '' },
      { Key: 'Office', Value: 'Rådhuset' },
      { Key: 'Manager', Value: 'i:0#.f|membership|eva@contoso.no' }
    ]
    const expected = {
      displayName: 'Kari Hansen',
      email: 'kari@contoso.no',
      jobTitle: 'Seniorrådgiver',
      department: 'Digitalisering',
      workPhone: '22 00 00 00',
      mobilePhone: undefined,
      office: 'Rådhuset',
      profileUrl: answer.PersonalUrl,
      managerAccount: 'i:0#.f|membership|eva@contoso.no'
    }
    expect(parseProfile({ ...answer, UserProfileProperties: properties })).toEqual(expected)
    expect(parseProfile({ ...answer, UserProfileProperties: { results: properties } })).toEqual(
      expected
    )
  })

  it('knows no one where the service knows no one', () => {
    expect(parseProfile({ 'odata.null': true })).toBeUndefined()
    expect(parseProfile({})).toBeUndefined()
    expect(parseProfile(null)).toBeUndefined()
  })
})

describe('fetchPersonProfile', () => {
  it('asks once per person and page, with an apostrophe in the login doubled, as OData wants it', async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => ({ AccountName: 'x', DisplayName: "Ola O'Brien" })
    }))
    global.fetch = fetchMock as any
    const [first, second] = await Promise.all([
      fetchPersonProfile("ola.o'brien@contoso.no"),
      fetchPersonProfile("OLA.O'BRIEN@contoso.no")
    ])
    expect(first).toBe(second)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect((fetchMock.mock.calls[0] as any)[0]).toBe(
      'https://contoso.sharepoint.com/sites/hub/_api/SP.UserProfiles.PeopleManager/GetPropertiesFor(accountName=@v)?@v=' +
        encodeURIComponent("'i:0#.f|membership|ola.o''brien@contoso.no'")
    )
  })

  it('forgets a failed read, so the next card tries again', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ AccountName: 'x', DisplayName: 'Kari' })
      })
    global.fetch = fetchMock as any
    await expect(fetchPersonProfile('kari@contoso.no')).rejects.toThrow()
    await expect(fetchPersonProfile('kari@contoso.no')).resolves.toMatchObject({
      displayName: 'Kari'
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
