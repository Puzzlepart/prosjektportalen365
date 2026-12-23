import {
  getPersonSearchProperties,
  getPersonSearchProperty,
  parseSearchPeople
} from './personSearch'

/**
 * The person columns' e-mail addresses from search: the property beside a column of names, and the
 * people in an `OWSUSER` value.
 */
describe('personSearch', () => {
  it('names the OWSUSER property beside a person column of names, and none for others', () => {
    const manager = {
      fieldName: 'RefinableString51',
      internalName: 'GtProjectManager',
      dataType: 'user'
    }
    expect(getPersonSearchProperty(manager)).toBe('GtProjectManagerOWSUSER')
    expect(getPersonSearchProperty({ ...manager, dataType: 'usermulti' })).toBe(
      'GtProjectManagerOWSUSER'
    )
    expect(
      getPersonSearchProperty({ ...manager, fieldName: 'GtProjectManagerOWSUSER' })
    ).toBeUndefined()
    expect(getPersonSearchProperty({ ...manager, internalName: undefined })).toBeUndefined()
    expect(getPersonSearchProperty({ ...manager, dataType: 'text' })).toBeUndefined()
    expect(
      getPersonSearchProperties([
        manager,
        { fieldName: 'Title', internalName: 'Title', dataType: 'text' }
      ])
    ).toEqual(['GtProjectManagerOWSUSER'])
  })

  it('reads each person in an OWSUSER value, by a semicolon or a line break', () => {
    expect(
      parseSearchPeople(
        'kari@contoso.no | Kari Nordmann | 693A i:0#.f|membership|kari@contoso.no;ola@contoso.no | Ola Nordmann | 693B'
      )
    ).toEqual([
      { email: 'kari@contoso.no', name: 'Kari Nordmann' },
      { email: 'ola@contoso.no', name: 'Ola Nordmann' }
    ])
    expect(parseSearchPeople('kari@contoso.no | Kari\nola@contoso.no | Ola')).toHaveLength(2)
    expect(parseSearchPeople('Kari Nordmann')).toEqual([])
    expect(parseSearchPeople(undefined)).toEqual([])
  })
})
