import { render, screen } from '@testing-library/react'
import strings from 'PortfolioWebPartsStrings'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import { format } from 'pp365-shared-library'
import * as React from 'react'
import { ProjectCardContext } from '../ProjectCard/context'
import { AwaitingSetupCard } from './AwaitingSetupCard'

/**
 * The card of a site that awaits the project setup, drawn alone with the context the project list
 * gives its cards. That the list draws it, first among the user's own projects and in no other
 * selection, is tested in `ProjectList.test.tsx`.
 */
const awaiting = {
  title: 'Nytt prosjekt',
  url: '/sites/nyttprosjekt',
  hasUserAccess: true,
  isUserMember: true,
  isAwaitingSetup: true,
  data: {}
}

function renderCard() {
  return render(
    <ProjectCardContext.Provider
      value={
        {
          project: awaiting,
          isDataLoaded: true,
          // As the web part's defaults.
          showProjectLogo: true,
          useDynamicColors: true,
          shouldDisplay: () => true
        } as any
      }
    >
      <AwaitingSetupCard />
    </ProjectCardContext.Provider>
  )
}

describe('AwaitingSetupCard', () => {
  it('tells that the site awaits the setup, and links to it under a name that says what the link completes (WCAG 2.4.4, 2.5.3)', () => {
    renderCard()
    expect(screen.getByText(strings.AwaitingSetupLabel)).toBeInTheDocument()
    expect(screen.getByText(strings.AwaitingSetupDescription)).toBeInTheDocument()
    const complete = screen.getByRole('link', {
      name: format(strings.CompleteSetupAriaLabel, 'Nytt prosjekt')
    })
    expect(complete).toHaveAttribute('href', '/sites/nyttprosjekt')
    // Several cards have the same button, so its name adds the project, after the text it shows.
    expect(complete.getAttribute('aria-label').startsWith(complete.textContent)).toBe(true)
  })

  it('breaks no rule axe can check (WCAG 2.1 A and AA)', async () => {
    // Scanned alone. In a drawing of the whole web part the same scan, of the same card by the same
    // rules, took sixty times as long, and went past the 30 seconds a test has in CI.
    const { container } = renderCard()
    expect(await axeComponent(container)).toHaveNoViolations()
  })
})
