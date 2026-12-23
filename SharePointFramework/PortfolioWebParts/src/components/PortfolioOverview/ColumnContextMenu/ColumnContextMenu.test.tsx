// The menu's items come from the hub list's barrel, whose title column can open ProjectWebParts'
// project information panel; that panel is not under test here, and loading its solution's module
// graph is what the mock avoids. jest.mock must come before the imports: Heft runs Jest on
// CommonJS output without Babel, so mocks are not hoisted.
jest.mock('pp365-projectwebparts/lib/components/ProjectInformationPanel', () => ({
  ProjectInformationPanel: () => null
}))
jest.mock('pp365-projectwebparts/lib/components/ProjectInformation', () => ({
  ProjectInformationPanel: () => null
}))

import { fireEvent, render, screen } from '@testing-library/react'
import {
  IListGridColumnMenuProps,
  IMenuItem,
  createColumnActionsMenuItem,
  format,
  getColumnMenuItems
} from 'pp365-shared-library'
import * as React from 'react'
import { PortfolioOverviewContext } from '../context'
import { ColumnContextMenu } from './ColumnContextMenu'
import { getColumnSettings } from './getColumnSettings'
import { useColumnContextMenu } from './useColumnContextMenu'

// The shared menu's texts, as ProjectWebParts' tests read them: the solution has no typings for
// the library's string module.
const libraryStrings = jest.requireActual('SharedLibraryStrings')

/**
 * The column header menu of the overview, on the lists' shared menu: sort both ways, the column's
 * custom orders, group by (for groupable columns), and the column settings with «Vis eller skjul
 * kolonner» for those who may manage columns, under the same rule as the toolbar's «Handlinger».
 * The rendered menu is
 * checked once (every open v9 menu costs tens of seconds to tear down under jsdom); the choices,
 * who may use them and what they dispatch are read from the shared menu's function over the
 * overview's props, since a nested v9 menu cannot be opened under jsdom at all.
 */
const column = (fieldName: string, name: string, extra: Record<string, any> = {}) =>
  ({
    key: fieldName,
    fieldName,
    name,
    minWidth: 100,
    dataType: 'text',
    data: { customSorts: [], isGroupable: false },
    ...extra
  }) as any

const customSort = { name: 'Fasene i rekkefølge', order: ['Konsept', 'Planlegge'] }

function provider(
  column: any,
  props: Record<string, any>,
  state: Record<string, any>,
  dispatch: jest.Mock,
  children: React.ReactNode
) {
  return (
    <PortfolioOverviewContext.Provider
      value={{
        props: {
          isSiteAdmin: false,
          pageContext: { user: { email: 'kari@contoso.no' } },
          ...props
        } as any,
        state: {
          columnContextMenu: { column, target: document.body },
          currentView: { author: 'ola@contoso.no' },
          ...state
        } as any,
        dispatch,
        layerHostId: 'layer',
        toasterId: 'toaster'
      }}
    >
      {children}
    </PortfolioOverviewContext.Provider>
  )
}

/** Renders the hook inside the overview's context and hands back the menu's items, props and the dispatch. */
function renderHook(
  column: any,
  props: Record<string, any> = {},
  state: Record<string, any> = {}
): { items: IMenuItem[]; menuProps: IListGridColumnMenuProps; dispatch: jest.Mock } {
  const dispatch = jest.fn()
  const captured: { menuProps?: IListGridColumnMenuProps } = {}
  /** Capture the menu's props without opening nested Fluent menus under jsdom. */
  const Probe: React.FC = () => {
    captured.menuProps = useColumnContextMenu()
    return null
  }
  render(provider(column, props, state, dispatch, <Probe />))
  return { items: getColumnMenuItems(captured.menuProps), menuProps: captured.menuProps, dispatch }
}

const byKey = (items: IMenuItem[], key: string) =>
  items.flatMap((item) => [item, ...(item.subMenuProps?.items ?? [])]).find((i) => i.key === key)
const dispatched = (dispatch: jest.Mock, type: string, payload: any) =>
  expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type, payload }))

describe('ColumnContextMenu', () => {
  it("shows the column's choices, and a chosen one dispatches", () => {
    const phase = column('GtProjectPhase', 'Fase', {
      data: { customSorts: [customSort], isGroupable: true }
    })
    const dispatch = jest.fn()
    render(provider(phase, {}, {}, dispatch, <ColumnContextMenu />))
    expect(
      screen.getByRole('menuitemcheckbox', { name: libraryStrings.ListSortAToZLabel })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitemcheckbox', { name: libraryStrings.ListSortZToALabel })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitemcheckbox', {
        name: format(libraryStrings.ListGroupByColumnLabel, 'Fase')
      })
    ).not.toHaveAttribute('aria-disabled', 'true')
    expect(
      screen.getByRole('menuitem', { name: libraryStrings.ListCustomSortsLabel })
    ).toHaveAttribute('aria-haspopup', 'menu')
    expect(
      screen.getByRole('menuitem', { name: libraryStrings.ListColumnSettingsLabel })
    ).toHaveAttribute('aria-haspopup', 'menu')
    // Menu items are clicked with a plain click event: user-event's pointer sequence on a v9 menu
    // item never settles under jsdom.
    fireEvent.click(
      screen.getByRole('menuitemcheckbox', { name: libraryStrings.ListSortAToZLabel })
    )
    dispatched(
      dispatch,
      'SET_SORT',
      expect.objectContaining({ column: phase, isSortedDescending: false })
    )
  })

  describe('the choices', () => {
    it('sort both ways', () => {
      const phase = column('GtProjectPhase', 'Fase')
      const { items, dispatch } = renderHook(phase)
      expect(byKey(items, 'SORT_ASC').text).toBe(libraryStrings.ListSortAToZLabel)
      byKey(items, 'SORT_ASC').onClick()
      dispatched(
        dispatch,
        'SET_SORT',
        expect.objectContaining({ column: phase, isSortedDescending: false })
      )
      byKey(items, 'SORT_DESC').onClick()
      dispatched(
        dispatch,
        'SET_SORT',
        expect.objectContaining({ column: phase, isSortedDescending: true })
      )
      expect(byKey(items, 'CUSTOM_SORTS_HEADER')).toBeUndefined()
    })

    it('group by, for a groupable column only', () => {
      expect(byKey(renderHook(column('Title', 'Tittel')).items, 'GROUP_BY').disabled).toBe(true)
      const phase = column('GtProjectPhase', 'Fase', {
        data: { customSorts: [], isGroupable: true }
      })
      const { items, dispatch } = renderHook(phase)
      const groupBy = byKey(items, 'GROUP_BY')
      expect(groupBy.disabled).toBe(false)
      expect(groupBy.text).toBe(format(libraryStrings.ListGroupByColumnLabel, 'Fase'))
      groupBy.onClick()
      dispatched(dispatch, 'SET_GROUP_BY', phase)
    })

    it('sort by a custom order of the column', () => {
      const phase = column('GtProjectPhase', 'Fase', {
        data: { customSorts: [customSort], isGroupable: true }
      })
      const { items, dispatch } = renderHook(phase)
      const customSorts = byKey(items, 'CUSTOM_SORTS_HEADER')
      expect(customSorts.subMenuProps.items.map((i) => i.text)).toEqual(['Fasene i rekkefølge'])
      customSorts.subMenuProps.items[0].onClick()
      dispatched(dispatch, 'SET_SORT', expect.objectContaining({ column: phase, customSort }))
    })

    it('checks the custom order in force and the grouping', () => {
      const phase = column('GtProjectPhase', 'Fase', {
        isSorted: true,
        data: { customSorts: [customSort], isGroupable: true }
      })
      const { menuProps } = renderHook(
        phase,
        {},
        { sortBy: { column: phase, customSort }, groupBy: phase }
      )
      expect(menuProps.customSort).toBe('Fasene i rekkefølge')
      expect(menuProps.groupBy).toBe('GtProjectPhase')
      const items = getColumnMenuItems(menuProps)
      expect([byKey(items, 'SORT_ASC').checked, byKey(items, 'SORT_DESC').checked]).toEqual([
        false,
        false
      ])
      expect(byKey(items, 'CUSTOM_SORT_0').checked).toBe(true)
      expect(byKey(items, 'GROUP_BY').checked).toBe(true)
    })

    it("the column's width from the keyboard, where the grid can resize it (WCAG 2.1.1)", () => {
      const phase = column('GtProjectPhase', 'Fase')
      const resizeColumn = jest.fn()
      const { items } = renderHook(
        phase,
        {},
        { columnContextMenu: { column: phase, target: document.body, resizeColumn } }
      )
      const resize = byKey(items, 'RESIZE_COLUMN')
      expect(resize.text).toBe(libraryStrings.ListResizeColumnLabel)
      const event = { type: 'click' }
      resize.onClick(event, resize)
      expect(resizeColumn).toHaveBeenCalledWith(event)
      // A column the grid cannot resize (the last one, when it fills its width) offers none.
      expect(byKey(renderHook(phase).items, 'RESIZE_COLUMN')).toBeUndefined()
    })

    it('edit, show or hide and add columns for a site admin or the view author, disabled for anyone else', () => {
      const title = column('Title', 'Tittel')
      const settings = (hook: ReturnType<typeof renderHook>) =>
        byKey(hook.items, 'COLUMN_SETTINGS').subMenuProps.items
      expect(settings(renderHook(title)).map((i) => [i.key, i.disabled])).toEqual([
        ['EDIT_COLUMN', true],
        ['DIVIDER_03', undefined],
        ['ADD_COLUMN', true],
        ['SHOW_HIDE_COLUMNS', true]
      ])
      expect(settings(renderHook(title, { isSiteAdmin: true })).map((i) => i.disabled)).toEqual([
        false,
        undefined,
        false,
        false
      ])
      const author = renderHook(title, {}, { currentView: { author: 'kari@contoso.no' } })
      const [edit, , add, showHide] = settings(author)
      expect(edit.disabled).toBe(false)
      edit.onClick()
      dispatched(author.dispatch, 'TOGGLE_COLUMN_FORM_PANEL', { isOpen: true, column: title })
      showHide.onClick()
      dispatched(author.dispatch, 'TOGGLE_EDIT_VIEW_COLUMNS_PANEL', { isOpen: true })
      add.onClick()
      dispatched(author.dispatch, 'TOGGLE_COLUMN_FORM_PANEL', { isOpen: true })
    })

    it("the toolbar's «Handlinger» under the same rule: for a site admin or the view author, not in a program view", () => {
      const dispatch = jest.fn()
      const actionsFor = (props: Record<string, any>, state: Record<string, any> = {}) =>
        createColumnActionsMenuItem(
          getColumnSettings({
            props: {
              isSiteAdmin: false,
              pageContext: { user: { email: 'kari@contoso.no' } },
              ...props
            },
            state: { currentView: { author: 'ola@contoso.no' }, ...state },
            dispatch
          } as any)
        )
      expect(actionsFor({}).hidden).toBe(true)
      expect(actionsFor({ isSiteAdmin: true }).hidden).toBe(false)
      const author = actionsFor({}, { currentView: { author: 'kari@contoso.no' } })
      expect(author.hidden).toBe(false)
      expect(author.items.map((i) => i.text)).toEqual([
        libraryStrings.ListAddColumnLabel,
        libraryStrings.ListShowHideColumnsLabel
      ])
      author.items[0].onClick(null)
      dispatched(dispatch, 'TOGGLE_COLUMN_FORM_PANEL', { isOpen: true })
      author.items[1].onClick(null)
      dispatched(dispatch, 'TOGGLE_EDIT_VIEW_COLUMNS_PANEL', { isOpen: true })
      const programView = { currentView: { author: 'ola@contoso.no', isProgramView: true } }
      expect(actionsFor({ isSiteAdmin: true }, programView).hidden).toBe(true)
    })

    it('a program view locks adding and showing or hiding columns, not editing one', () => {
      const programView = { currentView: { author: 'ola@contoso.no', isProgramView: true } }
      const title = renderHook(column('Title', 'Tittel'), { isSiteAdmin: true }, programView)
      expect(
        byKey(title.items, 'COLUMN_SETTINGS').subMenuProps.items.map((i) => i.disabled)
      ).toEqual([false, undefined, true, true])
    })

    it('closes by clearing the open menu', () => {
      const { menuProps, dispatch } = renderHook(column('Title', 'Tittel'))
      menuProps.onDismiss()
      dispatched(dispatch, 'TOGGLE_COLUMN_CONTEXT_MENU', null)
    })
  })
})
