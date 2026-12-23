// The toolbar hook reaches SharePoint through the data adapter, so it is mocked before the
// component is imported.
jest.mock('./useToolbarItems', () => ({
  useToolbarItems: () => ({ menuItems: [], farMenuItems: [] })
}))
// An open Fluent menu is positioned against its target, slow under jsdom: the column menu is its
// own items as buttons (the harness's stand-in).
jest.mock('pp365-shared-library', () =>
  jest.requireActual('pp365-jest-config/lib/columnMenuStandIn').withColumnMenuStandIn()
)

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import { format } from 'pp365-shared-library'
import * as React from 'react'
import { ProjectTimelineContext } from '../context'
import { TimelineList } from './TimelineList'

const libraryStrings = jest.requireActual('SharedLibraryStrings')

/**
 * The timeline's list view on the shared list shell (D52): the timeline items under the columns
 * the list defines, with typed cells, sorting and selection, and a search box over what the cells
 * show while the web part shows the list's commands. Asserted through roles and text.
 */

const listColumns = [
  {
    key: 'Title',
    fieldName: 'Title',
    name: 'Tittel',
    minWidth: 100,
    maxWidth: 200,
    data: { type: 'Text' }
  },
  {
    key: 'GtStartDate',
    fieldName: 'GtStartDate',
    name: 'Start',
    minWidth: 80,
    data: { type: 'DateTime' }
  },
  {
    key: 'GtBudget',
    fieldName: 'GtBudget',
    name: 'Budsjett',
    minWidth: 80,
    data: { type: 'Number' }
  },
  { key: 'GtOwner', fieldName: 'GtOwner', name: 'Eier', minWidth: 120, data: { type: 'User' } }
]

const listItems = [
  {
    Title: 'Milepæl B',
    GtStartDate: '2026-03-15T00:00:00Z',
    GtBudget: '2500',
    GtOwner: { Title: 'Kari Nordmann', EMail: 'kari@contoso.no' }
  },
  { Title: 'Milepæl A', GtStartDate: '2026-01-05T00:00:00Z', GtBudget: '100', GtOwner: null }
]

function renderList(props: Record<string, any> = { showTimelineListCommands: false }) {
  const setState = jest.fn()
  render(
    <ProjectTimelineContext.Provider
      value={
        {
          props,
          state: { data: { listItems, listColumns }, selectedItems: [] },
          setState
        } as any
      }
    >
      <TimelineList />
    </ProjectTimelineContext.Provider>
  )
  return { setState }
}

/**
 * The first cell of each row, in the order the rows show them.
 */
const rowTitles = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelectorAll('[role=gridcell]')[1]?.textContent.trim())

const setupUser = () => userEvent.setup({ pointerEventsCheck: 0 })

describe('TimelineList', () => {
  it('shows the columns the list defines', () => {
    renderList()
    for (const column of listColumns) {
      expect(screen.getByText(column.name)).toBeInTheDocument()
    }
  })

  it('shows the items sorted by title', () => {
    renderList()
    expect(rowTitles()).toEqual(['Milepæl A', 'Milepæl B'])
  })

  it('formats dates, numbers and people by the column type', () => {
    renderList()
    expect(screen.getByText('15.03.2026')).toBeInTheDocument()
    expect(screen.getByText('2500')).toBeInTheDocument()
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument()
    // The picture beside the name is hidden from screen readers, which read the name once.
    expect(screen.queryByRole('img', { name: 'Kari Nordmann' })).toBeNull()
  })

  it("formats dates in SharePoint's UI language, not a fixed Norwegian one", () => {
    document.documentElement.lang = 'en-US'
    try {
      renderList()
      expect(screen.getByText('03/15/2026')).toBeInTheDocument()
    } finally {
      document.documentElement.lang = ''
    }
  })

  it("sorts by another column from the menu its header opens on a click, as the portfolio overview's", async () => {
    const user = setupUser()
    renderList()
    const header = screen.getByRole('button', { name: 'Budsjett' })
    expect(header).toHaveAttribute('aria-haspopup', 'menu')
    await user.click(header)
    await user.click(
      screen.getByRole('menuitem', { name: libraryStrings.ListSortSmallestFirstLabel })
    )
    expect(rowTitles()).toEqual(['Milepæl A', 'Milepæl B'])
    expect(screen.queryByRole('menu')).toBeNull()
    await user.click(header)
    await user.click(
      screen.getByRole('menuitem', { name: libraryStrings.ListSortLargestFirstLabel })
    )
    expect(rowTitles()).toEqual(['Milepæl B', 'Milepæl A'])
  })

  it('groups by a column whose values repeat, «Ikke satt» last, and not by a date or a number', async () => {
    const user = setupUser()
    renderList()
    const groupBy = (name: string) => format(libraryStrings.ListGroupByColumnLabel, name)
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByRole('menuitem', { name: groupBy('Start') })).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    await user.click(screen.getByRole('button', { name: 'Eier' }))
    await user.click(screen.getByRole('menuitem', { name: groupBy('Eier') }))
    expect(
      screen
        .getAllByRole('row')
        .map((row) => row.textContent?.replace(/\s+/g, ' ').trim())
        .filter((text) => /^Eier:/.test(text))
    ).toEqual(['Eier: Kari Nordmann(1)', `Eier: ${libraryStrings.ListGroupNotSetLabel}(1)`])
  })

  it('reports the rows the user selects', async () => {
    const user = setupUser()
    const { setState } = renderList()
    const checkboxes = screen.getAllByRole('checkbox')
    // The first checkbox selects all; the rest are one per row.
    await user.click(checkboxes[1])
    await waitFor(() =>
      expect(setState).toHaveBeenCalledWith({
        selectedItems: expect.arrayContaining([expect.anything()])
      })
    )
    expect(setState.mock.calls[setState.mock.calls.length - 1][0].selectedItems).toHaveLength(1)
  })
  it("finds the rows by what their cells show, a person's name or a date as it reads", async () => {
    const user = setupUser()
    renderList({ showTimelineListCommands: true })
    const search = screen.getByRole('searchbox')
    await user.type(search, 'Kari')
    expect(rowTitles()).toEqual(['Milepæl B'])
    await user.clear(search)
    await user.type(search, '05.01.2026')
    expect(rowTitles()).toEqual(['Milepæl A'])
  })

  it('breaks no rule axe can check, with its search box and commands', async () => {
    renderList({ showTimelineListCommands: true })
    expect(await axeComponent(document.body)).toHaveNoViolations()
  })

  it("leaves out the search box and the commands while the web part hides the list's commands", () => {
    renderList()
    expect(screen.queryByRole('searchbox')).toBeNull()
    // The list's own title stays, over the table it names.
    expect(screen.getByRole('grid', { name: 'Tidslinjeinnhold' })).toBeInTheDocument()
  })
})
