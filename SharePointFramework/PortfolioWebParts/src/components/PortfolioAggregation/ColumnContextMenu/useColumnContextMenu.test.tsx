// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The list's cells reach ProjectWebParts' project information,
// which loads modules Jest cannot run; stand-ins, as in PortfolioAggregation.test.tsx.
jest.mock('pp365-projectwebparts/lib/components/ProjectInformationPanel', () => ({
  ProjectInformationPanel: ({ children }: any) => children ?? null
}))
jest.mock('pp365-projectwebparts/lib/components/ProjectInformation', () => ({
  ProjectInformationPanel: ({ children }: any) => children ?? null
}))

import { render } from '@testing-library/react'
import * as strings from 'PortfolioWebPartsStrings'
import {
  IListGridColumnMenuProps,
  IMenuItem,
  ProjectContentColumn,
  getColumnMenuItems
} from 'pp365-shared-library'
import * as React from 'react'
import { PortfolioAggregationContext } from '../context'
import {
  SET_GROUP_BY,
  SET_SORT,
  TOGGLE_COLUMN_CONTEXT_MENU,
  TOGGLE_COLUMN_FORM_PANEL,
  TOGGLE_EDIT_VIEW_COLUMNS_PANEL
} from '../reducer'
import { useColumnContextMenu } from './useColumnContextMenu'

// The shared menu's texts, as ProjectWebParts' tests read them: the solution has no typings for
// the library's string module.
const libraryStrings = jest.requireActual('SharedLibraryStrings')

/**
 * The aggregated overview's column menu, as the shared menu takes it: the two sorts and which is
 * checked, grouping, the column's width, and the column settings for a site administrator, which
 * a column outside the view and locked columns keep closed. The menu itself is not opened
 * (Fluent's menus hang under jsdom); its commands come from the shared menu's own function.
 */
const title = () =>
  new ProjectContentColumn({
    Id: 2,
    Title: 'Tittel',
    GtInternalName: 'Title',
    GtManagedProperty: 'Title',
    GtFieldDataType: 'Text',
    GtColMinWidth: 100,
    GtIsGroupable: true
  })

function menuFor(
  column: ProjectContentColumn,
  {
    resizeColumn,
    columns = [column],
    props = {}
  }: { resizeColumn?: (event: any) => void; columns?: any[]; props?: Record<string, any> } = {}
) {
  const dispatch = jest.fn()
  let menuProps: IListGridColumnMenuProps
  /** Capture the menu's props without opening a slow Fluent menu under jsdom. */
  const Probe: React.FC = () => {
    menuProps = useColumnContextMenu()
    return null
  }
  render(
    <PortfolioAggregationContext.Provider
      value={
        {
          state: { columns, columnContextMenu: { column, target: null, resizeColumn } },
          props: { pageContext: { legacyPageContext: { isSiteAdmin: false } }, ...props },
          dispatch
        } as any
      }
    >
      <Probe />
    </PortfolioAggregationContext.Provider>
  )
  const items = getColumnMenuItems(menuProps)
  const aToZ = items.find((i) => i.text === libraryStrings.ListSortAToZLabel)
  const zToA = items.find((i) => i.text === libraryStrings.ListSortZToALabel)
  return { aToZ, zToA, dispatch, checked: [!!aToZ?.checked, !!zToA?.checked], items, menuProps }
}

const byKey = (items: IMenuItem[], key: string): IMenuItem =>
  items.flatMap((item) => [item, ...(item.subMenuProps?.items ?? [])]).find((i) => i.key === key)

const SITE_ADMIN = { pageContext: { legacyPageContext: { isSiteAdmin: true } } }

describe('useColumnContextMenu', () => {
  it('"A til Å" sorts ascending and "Å til A" descending', () => {
    const column = title()
    const { aToZ, zToA, dispatch } = menuFor(column)
    aToZ.onClick(null)
    zToA.onClick(null)
    expect(dispatch.mock.calls).toEqual([
      [SET_SORT({ column, isSortedDescending: false })],
      [SET_SORT({ column, isSortedDescending: true })]
    ])
  })

  it('checks the direction the column is sorted in, and neither when it is not sorted', () => {
    const column = title()
    expect(menuFor(column).checked).toEqual([false, false])
    column.isSorted = true
    column.isSortedDescending = false
    expect(menuFor(column).checked).toEqual([true, false])
    column.isSortedDescending = true
    expect(menuFor(column).checked).toEqual([false, true])
  })

  it("offers the column's width from the keyboard where the grid can resize it (WCAG 2.1.1)", () => {
    const resizeColumn = jest.fn()
    const resize = byKey(menuFor(title(), { resizeColumn }).items, 'RESIZE_COLUMN')
    expect(resize.text).toBe(libraryStrings.ListResizeColumnLabel)
    const event = { type: 'click' }
    resize.onClick(event)
    expect(resizeColumn).toHaveBeenCalledWith(event)
    expect(byKey(menuFor(title()).items, 'RESIZE_COLUMN')).toBeUndefined()
  })

  it('groups by the column, and closes by clearing the open menu', () => {
    const column = title()
    const { items, dispatch, menuProps } = menuFor(column)
    byKey(items, 'GROUP_BY').onClick()
    menuProps.onDismiss()
    expect(dispatch.mock.calls).toEqual([
      [SET_GROUP_BY({ column })],
      [TOGGLE_COLUMN_CONTEXT_MENU(null)]
    ])
  })

  it('lets a site administrator edit, show or hide and add columns, and no one else', () => {
    const column = title()
    const settings = (props: Record<string, any>) =>
      ['EDIT_COLUMN', 'SHOW_HIDE_COLUMNS', 'ADD_COLUMN'].map(
        (key) => byKey(menuFor(column, { props }).items, key).disabled
      )
    expect(settings({})).toEqual([true, true, true])
    expect(settings(SITE_ADMIN)).toEqual([false, false, false])
    const { items, dispatch } = menuFor(column, { props: SITE_ADMIN })
    byKey(items, 'EDIT_COLUMN').onClick()
    byKey(items, 'SHOW_HIDE_COLUMNS').onClick()
    byKey(items, 'ADD_COLUMN').onClick()
    expect(dispatch.mock.calls).toEqual([
      [TOGGLE_COLUMN_FORM_PANEL({ isOpen: true, column })],
      [TOGGLE_EDIT_VIEW_COLUMNS_PANEL({ isOpen: true })],
      [TOGGLE_COLUMN_FORM_PANEL({ isOpen: true })]
    ])
  })

  it('keeps the settings of a column outside the view, and of locked columns, closed with why', () => {
    const outside = byKey(
      menuFor(title(), { columns: [], props: SITE_ADMIN }).items,
      'COLUMN_SETTINGS'
    )
    expect(outside).toMatchObject({ disabled: true, title: strings.ColumnSettingsDisabledTooltip })
    const locked = menuFor(title(), { props: { ...SITE_ADMIN, lockedColumns: true } }).items
    expect(byKey(locked, 'COLUMN_SETTINGS')).toMatchObject({
      disabled: true,
      title: strings.ColumnSettingsDisabledTooltip
    })
    expect(byKey(menuFor(title(), { props: SITE_ADMIN }).items, 'COLUMN_SETTINGS').disabled).toBe(
      false
    )
  })

  it('gives the add column its own two commands, locked with the columns', () => {
    const addColumn = { key: 'ADD_COLUMN', fieldName: '', name: 'Legg til kolonne' } as any
    expect(menuFor(addColumn, { props: SITE_ADMIN }).items.map((i) => [i.key, i.disabled])).toEqual(
      [
        ['ADD_COLUMN', false],
        ['SHOW_HIDE_COLUMNS', false]
      ]
    )
    expect(
      menuFor(addColumn, { props: { ...SITE_ADMIN, lockedColumns: true } }).items.map(
        (i) => i.disabled
      )
    ).toEqual([true, true])
  })
})
