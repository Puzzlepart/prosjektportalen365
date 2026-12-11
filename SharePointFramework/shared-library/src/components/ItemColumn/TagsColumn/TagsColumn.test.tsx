import { render, screen } from '@testing-library/react'
import * as React from 'react'
import { TagsColumn } from '.'

/** The path of the phase selector's arrow, as `PhaseArrowFilled` draws it. */
const PHASE_ARROW = 'M2 5.5H13.5L17.5 10L13.5 14.5H2L5 10Z'

/** The paths of the icons drawn in the cell. */
function iconPaths(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('svg path')).map((path) => path.getAttribute('d'))
}

/**
 * A column's value as tags. A project's phase is a tag with the phase selector's arrow for its
 * icon, in the portfolio overview and wherever else the phase column is shown as tags.
 */
describe('TagsColumn', () => {
  it("gives a project's phase the phase selector's arrow for its icon", () => {
    const { container } = render(
      <TagsColumn column={{ internalName: 'GtProjectPhase' } as any} columnValue='BP2' />
    )
    expect(screen.getByTitle('BP2')).toBeInTheDocument()
    expect(iconPaths(container)).toEqual([PHASE_ARROW])
  })

  it('gives another column its own icon, and a tag for each value', () => {
    const { container } = render(
      <TagsColumn column={{ internalName: 'GtProjectType' } as any} columnValue='Bygg;Anlegg' />
    )
    expect(screen.getByTitle('Bygg')).toBeInTheDocument()
    expect(screen.getByTitle('Anlegg')).toBeInTheDocument()
    expect(iconPaths(container)).not.toContain(PHASE_ARROW)
  })

  it('shows nothing without a value', () => {
    const { container } = render(
      <TagsColumn column={{ internalName: 'GtProjectPhase' } as any} columnValue='' />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
