// The quick-launch menu is tested separately; mock it before imports because Jest does not hoist mocks.
// A marked stand-in tells which rows have it.
jest.mock('../ProjectMenu', () => ({
  ProjectMenu: () => jest.requireActual('react').createElement('span', { 'data-testid': 'menu' })
}))
// An open Fluent menu is positioned against its target, which costs tens of seconds under jsdom:
// the column menu is its own items as buttons, from the menu's own function, choosing one closing
// it as the menu does. The menu itself is tested in the library.
jest.mock('pp365-shared-library', () => {
  const actual = jest.requireActual('pp365-shared-library')
  const React = jest.requireActual('react')
  /** The open column menu's commands, each a menu item that runs and closes. */
  const ListGridColumnMenu = (props: any) =>
    props.menu
      ? React.createElement(
          'div',
          { role: 'menu' },
          actual
            .getColumnMenuItems(props)
            .filter((item: any) => item.itemType !== 'divider')
            .map((item: any) =>
              React.createElement(
                'button',
                {
                  key: item.key,
                  role: 'menuitem',
                  'aria-disabled': item.disabled || undefined,
                  onClick: (event: any) => {
                    item.onClick?.(event, item)
                    props.onDismiss()
                  }
                },
                item.text
              )
            )
        )
      : null
  return { __esModule: true, ...actual, ListGridColumnMenu }
})

import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { List } from './List'
import { IListContext, ListContext } from './context'

// The shared menu's texts, as the solution's tests read them: it has no typings for the module.
const libraryStrings = jest.requireActual('SharedLibraryStrings')

/**
 * The project list's list view: one row per project with its title, phase and people, sorted by
 * title; a column's header opens the column menu, as in the portfolio overview, which sorts and
 * groups by the column. Asserted through roles and text, so it holds whichever grid renders the
 * rows.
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

  it('sorts by phase from the column menu its header opens, the sort named by the type of text', async () => {
    const user = setupUser()
    renderList([project('Alfa', { phase: 'Realisering' }), project('Bravo', { phase: 'Konsept' })])
    await user.click(screen.getByRole('button', { name: strings.PhaseLabel }))
    await user.click(screen.getByRole('menuitem', { name: libraryStrings.ListSortAToZLabel }))
    expect(rowTitles()).toEqual(['Bravo', 'Alfa'])
    expect(screen.queryByRole('menu')).toBeNull()
    await user.click(screen.getByRole('button', { name: strings.PhaseLabel }))
    await user.click(screen.getByRole('menuitem', { name: libraryStrings.ListSortZToALabel }))
    expect(rowTitles()).toEqual(['Alfa', 'Bravo'])
  })

  it('groups by a column from its menu, as the portfolio overview does, and takes the grouping away again', async () => {
    const user = setupUser()
    renderList([
      project('Alfa', { phase: 'Realisering' }),
      project('Bravo', { phase: 'Konsept' }),
      project('Charlie', { phase: undefined }),
      project('Delta', { phase: 'Konsept' })
    ])
    const groupBy = format(libraryStrings.ListGroupByColumnLabel, strings.PhaseLabel)
    await user.click(screen.getByRole('button', { name: strings.PhaseLabel }))
    await user.click(screen.getByRole('menuitem', { name: groupBy }))
    // The groups in Norwegian order, named by the column and the text, «Ikke satt» last, and the
    // projects by title in each.
    const rows = screen.getAllByRole('row').slice(1)
    expect(
      rows
        .map((row) => row.textContent?.replace(/\s+/g, ' ').trim())
        .filter((text) => /^Fase:/.test(text))
    ).toEqual(['Fase: Konsept(2)', 'Fase: Realisering(1)', `Fase: ${strings.NotSet}(1)`])
    // The titles' links in the rows' order (a grouped row has the groups' column first).
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Bravo',
      'Delta',
      'Alfa',
      'Charlie'
    ])
    // The header of the column grouped by is marked, and described (D63).
    const phase = screen.getByRole('button', { name: strings.PhaseLabel })
    expect(phase).toHaveAccessibleDescription(libraryStrings.ListGroupedByColumnDescription)
    await user.click(phase)
    await user.click(screen.getByRole('menuitem', { name: groupBy }))
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .some((row) => /^Fase:/.test(row.textContent ?? ''))
    ).toBe(false)
  })

  it('groups and sorts by a term field by the labels the cells show, not as «Ikke satt»', async () => {
    const user = setupUser()
    // A term field comes from the hub as an empty list, its labels in the text field beside it.
    const term = (type: string | null) => ({ data: { GtProjectType: [], GtProjectTypeText: type } })
    renderList(
      [
        project('Alfa', term('Veg')),
        project('Bravo', term('Anlegg')),
        project('Charlie', term(null)),
        project('Delta', term('Anlegg'))
      ],
      { secondaryField: 'GtProjectType' }
    )
    const header = strings.SecondaryFieldLabel
    await user.click(screen.getByRole('button', { name: header }))
    await user.click(
      screen.getByRole('menuitem', { name: format(libraryStrings.ListGroupByColumnLabel, header) })
    )
    expect(
      screen
        .getAllByRole('row')
        .map((row) => row.textContent?.replace(/\s+/g, ' ').trim())
        .filter((text) => text.startsWith(`${header}:`))
    ).toEqual([`${header}: Anlegg(2)`, `${header}: Veg(1)`, `${header}: ${strings.NotSet}(1)`])
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Bravo',
      'Delta',
      'Alfa',
      'Charlie'
    ])
  })

  it("opens the project's information from a button beside the title, as the portfolio overview does, and has none for a site that awaits the setup", async () => {
    const user = setupUser()
    const onShowProjectInformation = jest.fn()
    renderList(
      [
        project('Alfa'),
        project('Bravo', { hasUserAccess: false }),
        project('Nytt prosjekt', { isAwaitingSetup: true, phase: undefined })
      ],
      { onShowProjectInformation }
    )
    const buttons = screen.getAllByRole('button', { name: strings.ProjectInformationPanelButton })
    // Alfa's and Bravo's, the latter beside its title as text: none for the site awaiting setup.
    expect(buttons).toHaveLength(2)
    await user.click(buttons[0])
    expect(onShowProjectInformation).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Alfa' })
    )
    expect(screen.getByRole('link', { name: 'Alfa' })).toHaveAttribute('href', '/sites/alfa')
  })

  it('groups only by a column that can be grouped by: not by the title', async () => {
    const user = setupUser()
    renderList([project('Alfa'), project('Bravo')])
    await user.click(screen.getByRole('button', { name: strings.TitleLabel }))
    expect(
      screen.getByRole('menuitem', {
        name: format(libraryStrings.ListGroupByColumnLabel, strings.TitleLabel)
      })
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('has a button, with a name, that opens the column menu in the header of each column it sorts by, and in no other (WCAG 4.1.2)', async () => {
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
    sortButtons.forEach((button) => expect(button).toHaveAttribute('aria-haspopup', 'menu'))
    expect(await axeComponent(screen.getByRole('grid'))).toHaveNoViolations()
  })

  it("tells that a site awaits the setup where a project's phase is, gives it «Fullfør oppsett» in place of the quick menu, and breaks no rule axe can check (WCAG 2.1 A and AA)", async () => {
    renderList([
      project('Nytt prosjekt', { isAwaitingSetup: true, phase: undefined }),
      project('Alfa')
    ])
    const row = screen.getByRole('link', { name: 'Nytt prosjekt' }).closest('[role="row"]')
    expect(row).toHaveTextContent(strings.AwaitingSetupLabel)
    // A link to the site, named by the project as every such row has one (WCAG 2.4.4).
    expect(
      within(row as HTMLElement).getByRole('link', {
        name: format(strings.CompleteSetupAriaLabel, 'Nytt prosjekt')
      })
    ).toHaveAttribute('href', '/sites/nytt prosjekt')
    expect(within(row as HTMLElement).queryByTestId('menu')).toBeNull()
    const projectRow = screen.getByRole('link', { name: 'Alfa' }).closest('[role="row"]')
    expect(within(projectRow as HTMLElement).getByTestId('menu')).toBeInTheDocument()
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
    await user.click(screen.getByRole('menuitem', { name: libraryStrings.ListSortAToZLabel }))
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
