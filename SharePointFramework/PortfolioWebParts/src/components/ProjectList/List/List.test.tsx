// The quick-launch menu is tested separately; mock it before imports because Jest does not hoist mocks.
jest.mock('../ProjectMenu', () => ({ ProjectMenu: () => null }))

import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import * as strings from 'PortfolioWebPartsStrings'
import { List } from './List'
import { IListContext, ListContext } from './context'

/**
 * The project list's list view: one row per project with its title, phase and people, sorted by
 * title, sortable by the other columns. Asserted through roles and text, so it holds whichever
 * grid renders the rows.
 */

function project(title: string, overrides: Record<string, any> = {}) {
  return {
    title,
    url: `/sites/${title.toLowerCase()}`,
    hasUserAccess: true,
    phase: 'Gjennomføring',
    data: {},
    primaryUser: { name: 'Kari Nordmann' },
    secondaryUser: { name: 'Ola Nordmann' },
    ...overrides
  }
}

function renderList(projects: any[], context: Partial<IListContext> = {}) {
  render(
    <ListContext.Provider
      value={
        {
          projects,
          projectColumns: [],
          size: 'medium',
          shouldDisplay: () => true,
          ...context
        } as IListContext
      }
    >
      <List />
    </ListContext.Provider>
  )
}

/**
 * The project titles in the order the rows show them: the title's cell, after the logo's.
 */
const rowTitles = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelectorAll('[role="gridcell"]')[1]?.textContent)

const setupUser = () => userEvent.setup({ pointerEventsCheck: 0 })

describe('ProjectList list view', () => {
  it('shows the projects sorted by title', () => {
    renderList([project('Bravo'), project('Alfa')])
    expect(screen.getByText(strings.TitleLabel)).toBeInTheDocument()
    expect(rowTitles()).toEqual(['Alfa', 'Bravo'])
  })

  it('links the title to the project when the user has access, and shows plain text otherwise', () => {
    renderList([project('Alfa'), project('Bravo', { hasUserAccess: false })])
    expect(screen.getByRole('link', { name: 'Alfa' })).toHaveAttribute('href', '/sites/alfa')
    expect(screen.queryByRole('link', { name: 'Bravo' })).toBeNull()
    expect(screen.getByText('Bravo')).toBeInTheDocument()
  })

  it('shows the phase and the people', () => {
    renderList([project('Alfa', { phase: 'Konsept' })])
    expect(screen.getByText(strings.PhaseLabel)).toBeInTheDocument()
    expect(screen.getByText('Konsept')).toBeInTheDocument()
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument()
    expect(screen.getByText('Ola Nordmann')).toBeInTheDocument()
  })

  it('sorts by phase when its header is clicked', async () => {
    const user = setupUser()
    renderList([project('Alfa', { phase: 'Realisering' }), project('Bravo', { phase: 'Konsept' })])
    await user.click(screen.getByText(strings.PhaseLabel))
    expect(rowTitles()).toEqual(['Bravo', 'Alfa'])
  })

  it('has a sort button, with a name, in the header of each column it sorts by, and in no other (WCAG 4.1.2)', async () => {
    renderList([project('Alfa'), project('Bravo')])
    const [header] = screen.getAllByRole('row')
    expect(within(header).getAllByRole('columnheader')).toHaveLength(8)
    // The logo and the menu have nothing to sort by, and no field: the shared table gives their
    // headers no button. As buttons, in the list before the shared table, they had no name (axe's
    // `aria-command-name`). The two fields sort by their tags' text (`useList`).
    const sortButtons = within(header).getAllByRole('button')
    expect(sortButtons.map((button) => button.closest('[role="columnheader"]'))).toEqual(
      [1, 2, 3, 4, 5, 6].map((column) => within(header).getAllByRole('columnheader')[column])
    )
    expect(sortButtons.slice(0, 2).map((button) => button.textContent)).toEqual([
      strings.TitleLabel,
      strings.PhaseLabel
    ])
    sortButtons.forEach((button) => expect(button).toHaveAccessibleName())
    expect(await axeComponent(screen.getByRole('grid'))).toHaveNoViolations()
  })

  it("tells that a site awaits the setup where a project's phase is, gives it no menu, and breaks no rule axe can check (WCAG 2.1 A and AA)", async () => {
    renderList([
      project('Nytt prosjekt', { isAwaitingSetup: true, phase: undefined }),
      project('Alfa')
    ])
    const row = screen.getByRole('link', { name: 'Nytt prosjekt' }).closest('[role="row"]')
    expect(row).toHaveTextContent(strings.AwaitingSetupLabel)
    expect(await axeComponent(screen.getByRole('grid'))).toHaveNoViolations()
  })

  it('puts a site that awaits the setup ahead of the projects, by any column the list sorts by (#1807)', async () => {
    const user = setupUser()
    renderList([
      project('Alfa', { phase: 'Avslutning' }),
      project('Nytt prosjekt', { isAwaitingSetup: true, phase: undefined })
    ])
    // By title, as the list opens: «Nytt prosjekt» after «Alfa» alphabetically, yet first.
    expect(rowTitles()).toEqual(['Nytt prosjekt', 'Alfa'])
    await user.click(screen.getByRole('button', { name: strings.PhaseLabel }))
    expect(rowTitles()).toEqual(['Nytt prosjekt', 'Alfa'])
  })

  it('leaves out the columns the web part hides', () => {
    renderList([project('Alfa')], { shouldDisplay: (key) => key !== 'ProjectPhase' })
    expect(screen.queryByText(strings.PhaseLabel)).toBeNull()
    expect(screen.getByText(strings.TitleLabel)).toBeInTheDocument()
  })

  it('reads each person and the project once, with no role of their own on the pictures (WCAG 1.1.1, 4.1.2)', () => {
    // The data adapter gives each person the field's internal name as `role`.
    renderList([
      project('Alfa', {
        primaryUser: { name: 'Kari Nordmann', role: 'GtProjectOwner' },
        secondaryUser: { name: 'Ola Nordmann', role: 'GtProjectManager' }
      })
    ])
    expect(
      document.querySelectorAll('[role="GtProjectOwner"], [role="GtProjectManager"]')
    ).toHaveLength(0)
    // The picture beside the name, and the logo beside the title, are not read again.
    expect(screen.queryByRole('img', { name: 'Kari Nordmann' })).toBeNull()
    expect(screen.queryByRole('img', { name: /Alfa/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Alfa' })).toBeInTheDocument()
  })
})
