import { render, renderHook, screen } from '@testing-library/react'
import { buildPhaseAppearances, PhaseAppearancesContext, PhaseMark } from 'pp365-shared-library'
import * as React from 'react'
import { useOnRenderItemColumn } from './useOnRenderItemColumn'

const TERM_SET = '11111111-1111-1111-1111-111111111111'

const APPEARANCES = buildPhaseAppearances([
  {
    termSetId: TERM_SET,
    terms: [
      {
        id: 'bp2',
        labels: [{ name: 'BP2', languageTag: 'nb-NO', isDefault: true }],
        localProperties: [
          { setId: TERM_SET, properties: [{ key: 'DecisionPoint', value: 'true' }] }
        ]
      } as any
    ]
  }
])

/** The portfolio's phase column as the hub template delivers it: a text read from search. */
const PHASE_COLUMN = {
  key: 'GtProjectPhaseTextOWSTEXT',
  fieldName: 'GtProjectPhaseTextOWSTEXT',
  internalName: 'GtProjectPhase',
  dataType: 'text'
} as any

/** Renders a cell below the steps the phase term sets gave. */
function renderCell(item: Record<string, any>, column: any) {
  const { result } = renderHook(() => useOnRenderItemColumn())
  return render(
    <PhaseAppearancesContext.Provider value={APPEARANCES}>
      {result.current(item, 0, column)}
    </PhaseAppearancesContext.Provider>
  )
}

/**
 * The portfolio overview's cells. The phase column draws a project's phase as the phase selector
 * draws the step, whatever data type the column is set to.
 */
describe('useOnRenderItemColumn', () => {
  it('draws the phase as a phase mark, with what the column type shows as its fallback', () => {
    const { result } = renderHook(() => useOnRenderItemColumn())
    const cell = result.current({ GtProjectPhaseTextOWSTEXT: 'BP2' }, 0, PHASE_COLUMN) as any
    expect(cell.type).toBe(PhaseMark)
    expect(cell.props.name).toBe('BP2')
    expect(cell.props.fallback).toBeTruthy()
  })

  it('shows a decision point as one, and a name no term set has as the text it is', () => {
    const known = renderCell({ GtProjectPhaseTextOWSTEXT: 'BP2' }, PHASE_COLUMN)
    expect(known.container.querySelector('[data-phase-mark="decisionPoint"]')).toBeInTheDocument()
    known.unmount()
    const unknown = renderCell({ GtProjectPhaseTextOWSTEXT: 'Forprosjekt' }, PHASE_COLUMN)
    expect(unknown.container.querySelector('[data-phase-mark]')).toBeNull()
    expect(screen.getByText('Forprosjekt')).toBeInTheDocument()
  })

  it('draws the mark where the phase column is set to another type too', () => {
    const { container } = renderCell(
      { GtProjectPhaseTextOWSTEXT: 'BP2' },
      { ...PHASE_COLUMN, dataType: 'tags' }
    )
    expect(container.querySelector('[data-phase-mark="decisionPoint"]')).toBeInTheDocument()
  })

  it('leaves a project without a phase, and every other column, as before', () => {
    const empty = renderCell({ GtProjectPhaseTextOWSTEXT: '' }, PHASE_COLUMN)
    expect(empty.container.querySelector('[data-phase-mark]')).toBeNull()
    empty.unmount()
    const other = renderCell(
      { GtProjectTypeOWSTEXT: 'BP2' },
      {
        key: 'type',
        fieldName: 'GtProjectTypeOWSTEXT',
        internalName: 'GtProjectType',
        dataType: 'text'
      }
    )
    expect(other.container.querySelector('[data-phase-mark]')).toBeNull()
    expect(screen.getByText('BP2')).toBeInTheDocument()
  })
})
