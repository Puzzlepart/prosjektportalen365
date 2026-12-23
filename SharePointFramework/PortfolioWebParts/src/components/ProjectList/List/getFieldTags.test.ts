import { getFieldTags } from './getFieldTags'

/**
 * A field's tags as the list view's cell, sort and grouping read them: a term field comes from the
 * hub as an empty list, its labels in the text field beside it.
 */
describe('getFieldTags', () => {
  const project = (data: Record<string, any>) => ({ data }) as any

  it("reads a term field's labels from its text field when the field is an empty list", () => {
    expect(
      getFieldTags(
        project({ GtProjectType: [], GtProjectTypeText: 'Natur og miljø;Trafikk og samferdsel' }),
        'GtProjectType'
      )
    ).toEqual(['Natur og miljø', 'Trafikk og samferdsel'])
  })

  it("reads a text field's own value, split on semicolons, and nothing where there is none", () => {
    expect(getFieldTags(project({ GtArea: 'Vest; Øst' }), 'GtArea')).toEqual(['Vest', 'Øst'])
    expect(
      getFieldTags(project({ GtProjectType: [], GtProjectTypeText: null }), 'GtProjectType')
    ).toEqual([])
    expect(getFieldTags(project({}), '')).toEqual([])
    expect(getFieldTags({} as any, 'GtArea')).toEqual([])
  })
})
