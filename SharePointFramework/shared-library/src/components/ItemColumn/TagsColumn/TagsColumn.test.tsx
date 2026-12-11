import { render, screen } from '@testing-library/react'
import * as React from 'react'
import { TagsColumn } from '.'
import { PhaseArrowFilled } from '../../../icons'

/** The paths of the icons drawn in an element. */
function iconPaths(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('svg path')).map((path) => path.getAttribute('d'))
}

/** The path of the phase selector's arrow, as `PhaseArrowFilled` draws it. */
function phaseArrowPath(): string {
  const { container, unmount } = render(<PhaseArrowFilled />)
  const [path] = iconPaths(container)
  unmount()
  return path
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
    expect(iconPaths(container)).toEqual([phaseArrowPath()])
  })

  it('gives another column its own icon, and a tag for each value', () => {
    const { container } = render(
      <TagsColumn column={{ internalName: 'GtProjectType' } as any} columnValue='Bygg;Anlegg' />
    )
    expect(screen.getByTitle('Bygg')).toBeInTheDocument()
    expect(screen.getByTitle('Anlegg')).toBeInTheDocument()
    expect(iconPaths(container)).not.toContain(phaseArrowPath())
  })

  it('shows nothing without a value', () => {
    const { container } = render(
      <TagsColumn column={{ internalName: 'GtProjectPhase' } as any} columnValue='' />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
