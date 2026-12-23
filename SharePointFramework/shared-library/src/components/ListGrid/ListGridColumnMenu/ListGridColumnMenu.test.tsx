// An open Fluent menu is positioned against its target, which costs tens of seconds under jsdom
// (see the testing guide): the menu is a stand-in that keeps Fluent's contract for a menu opened
// from state. It shows its items while `open`, a check item shows the menu's checked values, and
// an item runs its `onClick` and closes the menu through `onOpenChange`, as Fluent's does. A
// submenu stays closed, as a nested v9 menu cannot be opened under jsdom; its items are read from
// the function that builds them. jest.mock must come before the imports: Heft runs Jest on
// CommonJS output without Babel, so mocks are not hoisted.
jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const React = jest.requireActual('react')
  const MenuContext = React.createContext({
    open: false,
    close: () => undefined,
    checkedValues: {} as Record<string, string[]>
  })
  /** Shares the controlled open state, the checked values and a way to close. */
  const Menu = ({ open, onOpenChange, checkedValues, children }: any) =>
    React.createElement(
      MenuContext.Provider,
      {
        value: { open, close: () => onOpenChange?.({}, { open: false }), checkedValues }
      },
      children
    )
  /** Shows the items only while the menu is open. */
  const MenuPopover = ({ children }: any) =>
    React.useContext(MenuContext).open
      ? React.createElement('div', { role: 'menu' }, children)
      : null
  /** Keeps the items together without Fluent's layout, saying which columns it keeps free. */
  const MenuList = ({ children, hasCheckmarks, hasIcons }: any) =>
    React.createElement(
      'div',
      { 'data-checkmarks': String(!!hasCheckmarks), 'data-icons': String(!!hasIcons) },
      children
    )
  /** Renders the trigger alone: the submenu it opens stays closed. */
  const MenuTrigger = ({ children }: any) => children
  /** A separator. */
  const MenuDivider = () => React.createElement('div', { role: 'separator' })
  /** Runs the item's action, then closes the menu. */
  const item =
    (role: string) =>
    ({ children, onClick, disabled, title, name, value }: any) => {
      const { close, checkedValues } = React.useContext(MenuContext)
      return React.createElement(
        'button',
        {
          role,
          title,
          'aria-disabled': disabled || undefined,
          'aria-checked':
            role === 'menuitemcheckbox' ? !!checkedValues?.[name]?.includes(value) : undefined,
          onClick: (event: any) => {
            onClick?.(event)
            close()
          }
        },
        children
      )
    }
  return {
    __esModule: true,
    ...actual,
    Menu,
    MenuPopover,
    MenuList,
    MenuTrigger,
    MenuDivider,
    MenuItem: item('menuitem'),
    MenuItemCheckbox: item('menuitemcheckbox')
  }
})

import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { IListColumn, IMenuItem } from '../../../types'
import { format } from '../../../util/format'
import { createColumnActionsMenuItem } from './createColumnActionsMenuItem'
import { ListGridColumnMenu } from './ListGridColumnMenu'
import { IListGridColumnMenuProps, IListGridColumnSettings } from './types'
import {
  getCheckedValues,
  getColumnMenuItems,
  getMenuListLayout,
  getSortLabels
} from './useListGridColumnMenu'

/**
 * The column menu every list shares: the two sorts, named by the column's type, and the keyboard's
 * way to change the column's width where the column has a handle; for the hub's overviews also the
 * column's own orders, grouping and the column settings. A choice closes the menu, and the menu
 * checks what the list is sorted and grouped by.
 */
const COLUMN = { key: 'Status', fieldName: 'Status', name: 'Status', minWidth: 100 } as IListColumn

const column = (extra: Record<string, any> = {}) =>
  ({ ...COLUMN, data: { customSorts: [], isGroupable: false }, ...extra }) as IListColumn

function menuWith(props: Partial<IListGridColumnMenuProps> = {}) {
  const onSort = jest.fn()
  const onDismiss = jest.fn()
  render(<ListGridColumnMenu onSort={onSort} onDismiss={onDismiss} {...props} />)
  const items = () =>
    screen
      .queryAllByRole('menuitem')
      .concat(screen.queryAllByRole('menuitemcheckbox'))
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map((item) => item.textContent)
  return { onSort, onDismiss, items }
}

/** The settings an overview passes: everything allowed, every handler a mock. */
const settings = (extra: Partial<IListGridColumnSettings> = {}): IListGridColumnSettings => ({
  canManage: true,
  onEdit: jest.fn(),
  onShowHide: jest.fn(),
  onAdd: jest.fn(),
  ...extra
})

const itemsFor = (props: Partial<IListGridColumnMenuProps>) =>
  getColumnMenuItems({
    onSort: jest.fn(),
    onDismiss: jest.fn(),
    menu: { column: column(), target: document.body },
    ...props
  })

const byKey = (items: IMenuItem[], key: string): IMenuItem =>
  items.flatMap((item) => [item, ...(item.subMenuProps?.items ?? [])]).find((i) => i.key === key)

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
    expect(onDismiss).toHaveBeenCalled()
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

  it('checks the direction the column is sorted in, however it was sorted', () => {
    menuWith({
      menu: {
        column: { ...COLUMN, isSorted: true, isSortedDescending: true },
        target: document.body
      }
    })
    expect(
      screen.getByRole('menuitemcheckbox', { name: strings.ListSortDescendingLabel })
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('menuitemcheckbox', { name: strings.ListSortAscendingLabel })
    ).toHaveAttribute('aria-checked', 'false')
  })

  it("names the sort by the column's type, as SharePoint's own column menus do", () => {
    const labels = (type: Record<string, any>) => getSortLabels({ ...COLUMN, ...type })
    expect(labels({ dataType: 'text' })).toEqual([
      strings.ListSortAToZLabel,
      strings.ListSortZToALabel
    ])
    expect(labels({ data: { type: 'User' } })).toEqual([
      strings.ListSortAToZLabel,
      strings.ListSortZToALabel
    ])
    expect(labels({ dataType: 'currency' })).toEqual([
      strings.ListSortSmallestFirstLabel,
      strings.ListSortLargestFirstLabel
    ])
    expect(labels({ data: { type: 'DateTime' } })).toEqual([
      strings.ListSortOldestFirstLabel,
      strings.ListSortNewestFirstLabel
    ])
    expect(labels({ data: { renderAs: 'Date' } })).toEqual([
      strings.ListSortOldestFirstLabel,
      strings.ListSortNewestFirstLabel
    ])
    expect(labels({ dataType: 'boolean' })).toEqual([
      strings.ListSortAscendingLabel,
      strings.ListSortDescendingLabel
    ])
    expect(labels({})).toEqual([strings.ListSortAscendingLabel, strings.ListSortDescendingLabel])
  })

  it("adds the overviews' commands in order: own orders, grouping, width and settings", () => {
    const resizeColumn = jest.fn()
    const items = itemsFor({
      menu: {
        column: column({ data: { customSorts: [{ name: 'Fasene' }], isGroupable: true } }),
        target: document.body,
        resizeColumn
      },
      onCustomSort: jest.fn(),
      onGroupBy: jest.fn(),
      columnSettings: settings()
    })
    expect(items.map((item) => item.key)).toEqual([
      'SORT_ASC',
      'SORT_DESC',
      'CUSTOM_SORTS_HEADER',
      'DIVIDER_01',
      'GROUP_BY',
      'DIVIDER_02',
      'RESIZE_COLUMN',
      'COLUMN_SETTINGS'
    ])
    expect(byKey(items, 'COLUMN_SETTINGS').subMenuProps.items.map((item) => item.key)).toEqual([
      'EDIT_COLUMN',
      'DIVIDER_03',
      'ADD_COLUMN',
      'SHOW_HIDE_COLUMNS'
    ])
    expect(byKey(items, 'GROUP_BY').text).toBe(format(strings.ListGroupByColumnLabel, 'Status'))
  })

  it('leaves out what a list does not pass, and the own orders where the column has none', () => {
    const items = itemsFor({ onCustomSort: jest.fn() })
    expect(items.map((item) => item.key)).toEqual(['SORT_ASC', 'SORT_DESC'])
  })

  it('runs the chosen command with the column', () => {
    const onCustomSort = jest.fn()
    const onGroupBy = jest.fn()
    const columnSettings = settings()
    const phase = column({ data: { customSorts: [{ name: 'Fasene' }], isGroupable: true } })
    const items = itemsFor({
      menu: { column: phase, target: document.body },
      onCustomSort,
      onGroupBy,
      columnSettings
    })
    byKey(items, 'CUSTOM_SORT_0').onClick()
    expect(onCustomSort).toHaveBeenCalledWith(phase, { name: 'Fasene' })
    byKey(items, 'GROUP_BY').onClick()
    expect(onGroupBy).toHaveBeenCalledWith(phase)
    byKey(items, 'EDIT_COLUMN').onClick()
    expect(columnSettings.onEdit).toHaveBeenCalledWith(phase)
    byKey(items, 'SHOW_HIDE_COLUMNS').onClick()
    expect(columnSettings.onShowHide).toHaveBeenCalled()
    byKey(items, 'ADD_COLUMN').onClick()
    expect(columnSettings.onAdd).toHaveBeenCalled()
  })

  it('groups only by a column that can be grouped by', () => {
    expect(byKey(itemsFor({ onGroupBy: jest.fn() }), 'GROUP_BY').disabled).toBe(true)
    const groupable = column({ data: { customSorts: [], isGroupable: true } })
    expect(
      byKey(
        itemsFor({ menu: { column: groupable, target: document.body }, onGroupBy: jest.fn() }),
        'GROUP_BY'
      ).disabled
    ).toBe(false)
  })

  it('disables the settings for someone who may not change columns, and adding and showing in a locked view', () => {
    const forUser = (extra: Partial<IListGridColumnSettings>) => {
      const items = itemsFor({ columnSettings: settings(extra) })
      return ['EDIT_COLUMN', 'SHOW_HIDE_COLUMNS', 'ADD_COLUMN'].map(
        (key) => byKey(items, key).disabled
      )
    }
    expect(forUser({})).toEqual([false, false, false])
    expect(forUser({ canManage: false })).toEqual([true, true, true])
    expect(forUser({ locked: true })).toEqual([false, true, true])
  })

  it("disables the column's settings with the reason the list gives", () => {
    const items = itemsFor({
      columnSettings: settings({ disabledReason: () => 'Bare i redigeringsmodus' })
    })
    expect(byKey(items, 'COLUMN_SETTINGS')).toMatchObject({
      disabled: true,
      title: 'Bare i redigeringsmodus'
    })
  })

  it("lines every item's icon up with the sorts', keeping the checks' column free in each", () => {
    const resizeColumn = jest.fn()
    menuWith({ menu: { column: COLUMN, target: document.body, resizeColumn } })
    const list = screen.getByRole('menu').firstElementChild
    expect(list).toHaveAttribute('data-checkmarks', 'true')
    expect(list).toHaveAttribute('data-icons', 'true')
    const items = itemsFor({
      menu: {
        column: column({ data: { customSorts: [{ name: 'Fasene' }], isGroupable: true } }),
        target: document.body,
        resizeColumn
      },
      onCustomSort: jest.fn(),
      onGroupBy: jest.fn(),
      columnSettings: settings()
    })
    expect(getMenuListLayout(items)).toEqual({ hasCheckmarks: true, hasIcons: true })
    // A submenu keeps only the columns its own items need.
    expect(getMenuListLayout(byKey(items, 'COLUMN_SETTINGS').subMenuProps.items)).toEqual({
      hasCheckmarks: false,
      hasIcons: true
    })
    expect(getMenuListLayout(byKey(items, 'CUSTOM_SORTS_HEADER').subMenuProps.items)).toEqual({
      hasCheckmarks: true,
      hasIcons: false
    })
  })

  it('takes the sort away when the sort in force is chosen again, a direction or an own order, and sorts as before without a way to take it away', () => {
    const onSort = jest.fn()
    const onClearSort = jest.fn()
    const onCustomSort = jest.fn()
    const sorted = column({ isSorted: true, data: { customSorts: [{ name: 'Fasene' }] } })
    const menu = { column: sorted, target: document.body }
    const items = itemsFor({ menu, onSort, onClearSort })
    // Ascending is in force: chosen again it takes the sort away; descending still sorts.
    byKey(items, 'SORT_ASC').onClick()
    expect(onClearSort).toHaveBeenCalledWith(sorted)
    expect(onSort).not.toHaveBeenCalled()
    byKey(items, 'SORT_DESC').onClick()
    expect(onSort).toHaveBeenCalledWith(sorted, true)
    // The own order in force, chosen again, takes it away too.
    const custom = itemsFor({ menu, onSort, onClearSort, onCustomSort, customSort: 'Fasene' })
    byKey(custom, 'CUSTOM_SORT_0').onClick()
    expect(onClearSort).toHaveBeenCalledTimes(2)
    expect(onCustomSort).not.toHaveBeenCalled()
    // A list without the way to take it away sorts the same way again.
    const before = itemsFor({ menu, onSort })
    byKey(before, 'SORT_ASC').onClick()
    expect(onSort).toHaveBeenLastCalledWith(sorted, false)
  })

  it('checks a custom order in force in place of a direction, and the grouping', () => {
    const phase = column({
      isSorted: true,
      data: { customSorts: [{ name: 'Fasene' }], isGroupable: true }
    })
    const items = itemsFor({
      menu: { column: phase, target: document.body },
      customSort: 'Fasene',
      onCustomSort: jest.fn(),
      groupBy: 'Status',
      onGroupBy: jest.fn()
    })
    expect(getCheckedValues(items)).toEqual({
      Status_customSort: ['Fasene'],
      groupBy: ['Status']
    })
  })
})

/**
 * The toolbar's «Handlinger», which took over from the add column's header in 1.16: adding a column
 * and showing or hiding the view's columns, under the column menu's rule, and hidden where that rule
 * would disable both.
 */
describe('createColumnActionsMenuItem', () => {
  it('offers adding a column and showing or hiding the columns, each running its own handler', () => {
    const columnSettings = settings()
    const actions = createColumnActionsMenuItem(columnSettings)
    expect(actions.text).toBe(strings.ListActionsLabel)
    expect(actions.hidden).toBe(false)
    expect(actions.items.map((item) => item.text)).toEqual([
      strings.ListAddColumnLabel,
      strings.ListShowHideColumnsLabel
    ])
    actions.items[0].onClick(null)
    expect(columnSettings.onAdd).toHaveBeenCalled()
    expect(columnSettings.onShowHide).not.toHaveBeenCalled()
    actions.items[1].onClick(null)
    expect(columnSettings.onShowHide).toHaveBeenCalled()
  })

  it('is hidden for someone who may not change the columns, and in a locked view', () => {
    expect(createColumnActionsMenuItem(settings({ canManage: false })).hidden).toBe(true)
    expect(createColumnActionsMenuItem(settings({ locked: true })).hidden).toBe(true)
  })
})
