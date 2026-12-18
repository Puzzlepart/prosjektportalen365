// An open Fluent menu is positioned against its target, slow under jsdom: the column menu is its
// own items as buttons (the harness's stand-in). Before the imports: Jest does not hoist mocks.
jest.mock('pp365-shared-library', () =>
  jest.requireActual('pp365-jest-config/lib/columnMenuStandIn').withColumnMenuStandIn()
)

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format } from 'pp365-shared-library'
import * as React from 'react'
import { SectionListGrid } from './SectionListGrid'

const libraryStrings = jest.requireActual('SharedLibraryStrings')

/**
 * A status report section's table with the lists' column menu (D76): a header's click opens it,
 * and it sorts numbers and dates by value with the rows without one last, groups by a column whose
 * values repeat, and leaves the rows in the list view's order until then.
 */
const columns = [
  { key: 'Title', fieldName: 'Title', name: 'Tittel', minWidth: 100, data: { type: 'Text' } },
  {
    key: 'GtStatus',
    fieldName: 'GtStatus',
    name: 'Status',
    minWidth: 100,
    data: { type: 'Choice' }
  },
  {
    key: 'GtDate',
    fieldName: 'GtDate',
    name: 'Godkjent dato',
    minWidth: 100,
    data: { type: 'DateTime' }
  },
  {
    key: 'GtFactor',
    fieldName: 'GtFactor',
    name: 'Risikofaktor',
    minWidth: 100,
    data: { type: 'Number' }
  }
] as any[]

const items = [
  { Title: 'Bygging', GtStatus: 'Små avvik', GtDate: '01.10.2024', GtFactor: '9' },
  { Title: 'Åpning', GtStatus: 'Godkjent', GtDate: '', GtFactor: '16' },
  { Title: 'Design', GtStatus: 'Små avvik', GtDate: '02.05.2025', GtFactor: '12' }
]

const titles = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelectorAll('[role=gridcell]')[0]?.textContent.trim())
    .filter(Boolean)

const setupUser = () => userEvent.setup({ pointerEventsCheck: 0 })

describe('SectionListGrid', () => {
  it("keeps the list view's order until a column's menu, opened by a click, sorts numbers by value", async () => {
    const user = setupUser()
    render(<SectionListGrid items={items} columns={columns} />)
    expect(titles()).toEqual(['Bygging', 'Åpning', 'Design'])
    const factor = screen.getByRole('button', { name: 'Risikofaktor' })
    expect(factor).toHaveAttribute('aria-haspopup', 'menu')
    await user.click(factor)
    await user.click(
      screen.getByRole('menuitem', { name: libraryStrings.ListSortSmallestFirstLabel })
    )
    // By value: 9, 12, 16, where text put «12» and «16» before «9».
    expect(titles()).toEqual(['Bygging', 'Design', 'Åpning'])
  })

  it('sorts dates newest first with the row without a date last', async () => {
    const user = setupUser()
    render(<SectionListGrid items={items} columns={columns} />)
    await user.click(screen.getByRole('button', { name: 'Godkjent dato' }))
    await user.click(
      screen.getByRole('menuitem', { name: libraryStrings.ListSortNewestFirstLabel })
    )
    expect(titles()).toEqual(['Design', 'Bygging', 'Åpning'])
  })

  it('groups by a column whose values repeat, and not by a number', async () => {
    const user = setupUser()
    render(<SectionListGrid items={items} columns={columns} />)
    await user.click(screen.getByRole('button', { name: 'Risikofaktor' }))
    expect(
      screen.getByRole('menuitem', {
        name: format(libraryStrings.ListGroupByColumnLabel, 'Risikofaktor')
      })
    ).toHaveAttribute('aria-disabled', 'true')
    await user.click(screen.getByRole('button', { name: 'Status' }))
    await user.click(
      screen.getByRole('menuitem', {
        name: format(libraryStrings.ListGroupByColumnLabel, 'Status')
      })
    )
    expect(
      screen
        .getAllByRole('row')
        .map((row) => row.textContent?.replace(/\s+/g, ' ').trim())
        .filter((text) => /^Status:/.test(text))
    ).toEqual(['Status: Godkjent(1)', 'Status: Små avvik(2)'])
  })
})
