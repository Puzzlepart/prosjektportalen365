import { act, render } from '@testing-library/react'
import { ItemFieldValues } from 'pp365-shared-library'
import * as React from 'react'
import { ProjectStatusContext } from '../context'
import { copyFieldValue, useCreateNewStatusReport } from './useCreateNewStatusReport'

/** Two terms as SharePoint gives them when read: `Label` is the term's number, not its name. */
const NORTH = { Label: '6', TermGuid: '11111111-1111-4111-8111-111111111111', WssId: 6 }
const SOUTH = { Label: '7', TermGuid: '22222222-2222-4222-8222-222222222222', WssId: 7 }

// A new report is given the last report's values. SharePoint keeps the `Label` a term is written
// with as the term's name, and gives the term's number in the site's hidden list of terms as its
// `Label` when it is read: copied as read, a new report gets «6» for «Region nord». A term goes
// with its name, from the last report's text of the field, which the data service gives the
// term's name.
describe('copyFieldValue', () => {
  it('copies a value that is not a term as it is', () => {
    expect(copyFieldValue('Choice', { value: 'Grønn', valueAsText: 'Grønn' })).toBe('Grønn')
    expect(copyFieldValue('User', { value: 12, valueAsText: '12' })).toBe(12)
    // `ItemFieldValues.get` gives null for a field the last report does not have.
    expect(copyFieldValue('Text', null as any)).toBeUndefined()
  })

  it('gives a term with its name, not its number, and keeps its ID and number', () => {
    expect(
      copyFieldValue('TaxonomyFieldType', { value: NORTH, valueAsText: 'Region nord' })
    ).toEqual({ ...NORTH, Label: 'Region nord' })
  })

  it('gives several terms with their names, in the shape they were read', () => {
    const named = [
      { ...NORTH, Label: 'Region nord' },
      { ...SOUTH, Label: 'Region sør' }
    ]
    const text = 'Region nord;Region sør'
    expect(
      copyFieldValue('TaxonomyFieldTypeMulti', { value: [NORTH, SOUTH], valueAsText: text })
    ).toEqual(named)
    expect(
      copyFieldValue('TaxonomyFieldTypeMulti', {
        value: { results: [NORTH, SOUTH] },
        valueAsText: text
      })
    ).toEqual({ results: named })
  })

  it('leaves out a term whose name is not known, rather than give it its number for a name', () => {
    expect(copyFieldValue('TaxonomyFieldType', { value: NORTH, valueAsText: '6' })).toBeUndefined()
    expect(copyFieldValue('TaxonomyFieldType', { value: NORTH })).toBeUndefined()
    expect(
      copyFieldValue('TaxonomyFieldTypeMulti', {
        value: [NORTH, SOUTH],
        valueAsText: 'Region nord'
      })
    ).toBeUndefined()
  })
})

describe('useCreateNewStatusReport', () => {
  it("opens the panel for a new report with the last report's values, its term by name", async () => {
    const lastReport = {
      fieldValues: ItemFieldValues.create({
        fieldValues: { GtcArea: NORTH, GtOverallStatus: 'Grønn', GtSectionDataJson: '{}' },
        fieldValuesAsText: { GtcArea: 'Region nord', GtOverallStatus: 'Grønn' }
      })
    }
    const field = (internalName: string, type: string) => ({
      internalName,
      type,
      isReadOnly: false
    })
    const dispatch = jest.fn()
    let create: () => Promise<void>
    const Probe: React.FC = () => {
      create = useCreateNewStatusReport()
      return null
    }
    render(
      <ProjectStatusContext.Provider
        value={
          {
            props: { siteId: 'site-1', webTitle: 'Frisbeegolfbane', subProjects: '' },
            state: {
              selectedScope: '',
              data: {
                reports: [lastReport],
                reportFields: [
                  field('GtcArea', 'TaxonomyFieldType'),
                  field('GtOverallStatus', 'Choice'),
                  field('GtSectionDataJson', 'Note')
                ],
                properties: { templateParameters: {} }
              }
            },
            dispatch
          } as any
        }
      >
        <Probe />
      </ProjectStatusContext.Provider>
    )
    await act(() => create())
    const { reportProps } = dispatch.mock.calls[0][0].payload
    expect(reportProps.GtcArea).toEqual({ ...NORTH, Label: 'Region nord' })
    expect(reportProps.GtOverallStatus).toBe('Grønn')
    expect(reportProps).not.toHaveProperty('GtSectionDataJson')
  })
})
