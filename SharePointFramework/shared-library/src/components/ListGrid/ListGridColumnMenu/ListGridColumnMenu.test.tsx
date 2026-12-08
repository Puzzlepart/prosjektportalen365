// An open Fluent menu is positioned against its target, which costs tens of seconds under jsdom
// (see the testing guide): the menu is a stand-in that keeps Fluent's contract for a menu opened
// from state. It shows its items while `open`, and an item runs its `onClick` and closes the menu
// through `onOpenChange`, as Fluent's does. jest.mock must come before the imports: Heft runs Jest
// on CommonJS output without Babel, so mocks are not hoisted.
jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const React = jest.requireActual('react')
  const MenuContext = React.createContext({ open: false, close: () => undefined })
  /** Shares the controlled open state and a way to close, without Fluent's positioning. */
  const Menu = ({ open, onOpenChange, children }: any) =>
    React.createElement(
      MenuContext.Provider,
      { value: { open, close: () => onOpenChange?.({}, { open: false }) } },
      children
    )
  /** Shows the items only while the menu is open. */
  const MenuPopover = ({ children }: any) =>
    React.useContext(MenuContext).open
      ? React.createElement('div', { role: 'menu' }, children)
      : null
  /** Keeps the items together without Fluent's layout. */
  const MenuList = ({ children }: any) => React.createElement(React.Fragment, null, children)
  /** Runs the item's action, then closes the menu. */
  const MenuItem = ({ children, onClick }: any) => {
    const { close } = React.useContext(MenuContext)
    return React.createElement(
      'button',
      {
        role: 'menuitem',
        onClick: (event: any) => {
          onClick?.(event)
          close()
        }
      },
      children
    )
  }
  return { __esModule: true, ...actual, Menu, MenuPopover, MenuList, MenuItem }
})

import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { IListColumn } from '../../../types'
import { ListGridColumnMenu } from './ListGridColumnMenu'
import { IListGridColumnMenuProps } from './types'

/**
 * The column menu of a list that sorts its own rows: closed without a column, the two sorts, and
 * the keyboard's way to change the column's width where the column has a handle; a choice closes
 * the menu.
 */
const COLUMN = { key: 'Status', fieldName: 'Status', name: 'Status', minWidth: 100 } as IListColumn

function menuWith(props: Partial<IListGridColumnMenuProps> = {}) {
  const onSort = jest.fn()
  const onDismiss = jest.fn()
  render(<ListGridColumnMenu onSort={onSort} onDismiss={onDismiss} {...props} />)
  const items = () => screen.queryAllByRole('menuitem').map((item) => item.textContent)
  return { onSort, onDismiss, items }
}

describe('ListGridColumnMenu', () => {
  it('shows nothing while no column has opened it', () => {
    expect(menuWith().items()).toEqual([])
  })

  it('sorts the column both ways, and closes', () => {
    const { onSort, onDismiss, items } = menuWith({
      menu: { column: COLUMN, target: document.body }
    })
    expect(items()).toEqual([strings.ListSortAscendingLabel, strings.ListSortDescendingLabel])
    fireEvent.click(screen.getByText(strings.ListSortDescendingLabel))
    expect(onSort).toHaveBeenCalledWith(COLUMN, true)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText(strings.ListSortAscendingLabel))
    expect(onSort).toHaveBeenLastCalledWith(COLUMN, false)
  })

  it("hands the item's event to the column's keyboard resize, where the column has a handle (WCAG 2.1.1)", () => {
    const resizeColumn = jest.fn()
    const { items } = menuWith({ menu: { column: COLUMN, target: document.body, resizeColumn } })
    expect(items()).toEqual([
      strings.ListSortAscendingLabel,
      strings.ListSortDescendingLabel,
      strings.ListResizeColumnLabel
    ])
    fireEvent.click(screen.getByText(strings.ListResizeColumnLabel))
    expect(resizeColumn).toHaveBeenCalledWith(expect.objectContaining({ type: 'click' }))
  })
})
