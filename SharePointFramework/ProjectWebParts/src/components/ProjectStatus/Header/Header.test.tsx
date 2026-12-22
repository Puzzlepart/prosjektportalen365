// jest.mock must come BEFORE the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mock calls are not hoisted. TypeScript keeps statement order, which is what makes this work.
jest.mock('./useHeader', () => ({
  useHeader: jest.fn(() => ({
    title: 'Prosjektstatus – Delprosjekt A',
    description: 'Publisert',
    isShieldedProject: false
  }))
}))

import * as React from 'react'
import { render, screen } from '@testing-library/react'
import { Header } from './Header'
import { useHeader } from './useHeader'

/**
 * Checks heading levels and title descriptions using the shared WebPartTitle component.
 */
describe('ProjectStatus Header', () => {
  it('renders the title as the heading, with an info button for the description', () => {
    render(<Header />)
    // WebPartTitle renders one <h2> (#1788: it was an <h2> around a second heading), and an info
    // button named after the title, whose popover shows the description. The name is Norwegian,
    // as the strings resolve in tests; the library's strings have no typings here.
    expect(
      screen.getByRole('heading', { level: 2, name: 'Prosjektstatus – Delprosjekt A' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Informasjon om Prosjektstatus – Delprosjekt A' })
    ).toBeInTheDocument()
  })

  it('heads a section at the level it is given, as in the project information (WCAG 1.3.1)', () => {
    // There it sits under the project information's own <h2>, beside the parent projects' <h3>,
    // and was a second <h2> (#1788).
    render(<Header headingLevel={3} />)
    expect(
      screen.getByRole('heading', { level: 3, name: 'Prosjektstatus – Delprosjekt A' })
    ).toBeInTheDocument()
  })

  it('marks a shielded project beside the status page title, not beside the section in the project information', () => {
    // SharedLibraryStrings' ShieldedIndicatorText («Skjermet» in nb-no); its strings have no
    // typings here.
    ;(useHeader as jest.Mock).mockReturnValue({
      title: 'Prosjektstatus',
      description: 'Publisert',
      isShieldedProject: true
    })
    const view = render(<Header />)
    expect(screen.getByText('Skjermet')).toBeInTheDocument()
    view.unmount()
    // There the project information's own title carries the tag.
    render(<Header headingLevel={3} />)
    expect(screen.queryByText('Skjermet')).toBeNull()
  })
})
