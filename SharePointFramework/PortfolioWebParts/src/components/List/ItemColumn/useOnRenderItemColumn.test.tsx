import { render, renderHook, screen } from '@testing-library/react'
import { ColumnRenderComponentRegistry } from 'pp365-shared-library'
import * as React from 'react'
import { ConfigColumn } from './ConfigColumn'
import { useOnRenderItemColumn } from './useOnRenderItemColumn'

/** The portfolio's phase column as the hub template delivers it: a text read from search. */
const PHASE_COLUMN = {
  key: 'GtProjectPhaseTextOWSTEXT',
  fieldName: 'GtProjectPhaseTextOWSTEXT',
  internalName: 'GtProjectPhase',
  dataType: 'text'
} as any

/** The cell the renderer makes for a project's value in a column. */
function cellOf(item: Record<string, any>, column: any) {
  const { result } = renderHook(() => useOnRenderItemColumn())
  return result.current(item, 0, column) as React.ReactElement
}

/**
 * The portfolio overview's cells. The phase column shows a project's phase as a tag, with the
 * phase selector's arrow for its icon, also where the column has the type it is delivered with.
 */
describe('useOnRenderItemColumn', () => {
  it('shows the phase as a tag where the phase column is a text, as it is delivered', () => {
    const cell = cellOf({ GtProjectPhaseTextOWSTEXT: 'BP2' }, PHASE_COLUMN)
    expect(cell.type).toBe(ColumnRenderComponentRegistry.getComponent('tags'))
    expect((cell.props as any).columnValue).toBe('BP2')
    render(cell)
    expect(screen.getByTitle('BP2')).toBeInTheDocument()
  })

  it('shows the phase as a tag where the column is set to tags too', () => {
    const cell = cellOf({ GtProjectPhaseTextOWSTEXT: 'BP2' }, { ...PHASE_COLUMN, dataType: 'tags' })
    expect(cell.type).toBe(ColumnRenderComponentRegistry.getComponent('tags'))
  })

  it('keeps another type the phase column is given, and a value it has a configuration for', () => {
    const asNote = cellOf(
      { GtProjectPhaseTextOWSTEXT: 'BP2' },
      { ...PHASE_COLUMN, dataType: 'note' }
    )
    expect(asNote.type).toBe(ColumnRenderComponentRegistry.getComponent('note'))
    const configured = cellOf(
      { GtProjectPhaseTextOWSTEXT: 'BP2' },
      { ...PHASE_COLUMN, data: { config: { BP2: { color: '#17706a', iconName: 'Flag' } } } }
    )
    expect(configured.type).toBe(ConfigColumn)
  })

  it('leaves a project without a phase, and every other column, as text', () => {
    const empty = cellOf({ GtProjectPhaseTextOWSTEXT: '' }, PHASE_COLUMN)
    expect(empty.type).toBe('span')
    const other = cellOf(
      { GtProjectTypeOWSTEXT: 'BP2' },
      {
        key: 'type',
        fieldName: 'GtProjectTypeOWSTEXT',
        internalName: 'GtProjectType',
        dataType: 'text'
      }
    )
    expect(other.type).toBe('span')
    expect((other.props as any).children).toBe('BP2')
  })
})
