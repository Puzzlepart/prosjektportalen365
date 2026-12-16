import { act, renderHook } from '@testing-library/react'
import { PortfolioOverviewView } from 'pp365-shared-library'
import { TelemetryProvider } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import React, { FC, PropsWithChildren } from 'react'
import { PortfolioOverviewContext } from '../context'
import { CHANGE_VIEW, SET_VIEW_FORM_PANEL } from '../reducer'
import { useViewFormPanel } from './useViewFormPanel'

/**
 * The portfolio overview's view panel as the shared one takes it: a new view starts from the view
 * shown; a new view is added to the views list with the columns of the view it was made from, an
 * edited one is updated; either is shown and the form closes. A view the list has taken is counted
 * as saved, once, for the web part the overview is in; one the list refuses is thrown on to the
 * shared panel, which tells of it and counts it (its tests), with nothing shown, closed or counted
 * as saved here.
 */
const QUERY = 'DepartmentId:{5c7d2f6a-3b1e-4d8c-9a0f-6e2b1c4d7f80} contentclass:STS_Site'

function currentView() {
  return new PortfolioOverviewView({
    Id: 7,
    Title: 'Alle prosjekter',
    GtSearchQuery: QUERY,
    GtSortOrder: 10,
    GtPortfolioColumnsId: [1, 2],
    GtPortfolioRefinersId: [2],
    GtPortfolioGroupById: 2
  }).configure([])
}

/**
 * The panel's props in an overview that shows `Alle prosjekter`, open for a new view or to edit
 * the one shown.
 *
 * @param isEditing Whether the form edits the view shown
 * @param alias The alias of the web part the overview is in
 * @param otherViews The overview's other views
 */
function formHook(isEditing: boolean, alias = 'PortfolioOverviewWebPart', otherViews: any[] = []) {
  const view = currentView()
  const portalDataService = {
    updateItemInList: jest.fn((..._args: unknown[]) => Promise.resolve()),
    addItemToList: jest.fn((..._args: unknown[]) => Promise.resolve({ Id: 12 }))
  }
  const context = {
    props: { dataAdapter: { portalDataService }, configuration: { views: [view, ...otherViews] } },
    state: { currentView: view, viewForm: isEditing ? { isOpen: true, view } : { isOpen: true } },
    dispatch: jest.fn()
  } as any
  const WebPart: FC<PropsWithChildren> = ({ children }) => (
    <TelemetryProvider component={alias}>
      <PortfolioOverviewContext.Provider value={context}>
        {children}
      </PortfolioOverviewContext.Provider>
    </TelemetryProvider>
  )
  const { result } = renderHook(() => useViewFormPanel(), { wrapper: WebPart })
  return { result, context, portalDataService }
}

/** The actions the hook dispatched, by their type. */
const dispatched = (context: any) => context.dispatch.mock.calls.map(([action]) => action.type)

/** Saves the view the panel opened with, changed as given. */
const saveAs = (result: any, changes: Record<string, any>) =>
  act(() =>
    result.current.list.save({ ...result.current.values, ...changes }, result.current.isEditing)
  )

beforeEach(() => startTestTelemetry())

describe('useViewFormPanel (portfolio overview)', () => {
  it('starts a new view from the view shown: its search query, a sort order after it, personal', () => {
    const { result } = formHook(false)
    expect(result.current.isEditing).toBe(false)
    expect(result.current.values).toEqual({
      title: '',
      sortOrder: 11,
      searchQuery: QUERY,
      iconName: 'Location',
      isDefaultView: false,
      isPersonalView: true
    })
    expect(result.current.list).toMatchObject({
      sortOrder: true,
      personalView: true,
      defaultView: { isSetElsewhere: false }
    })
  })

  it('adds a new view with the columns of the view it was made from, shows it and counts it as saved', async () => {
    const { result, context, portalDataService } = formHook(false)
    await saveAs(result, { title: 'Mine prosjekter' })
    expect(portalDataService.addItemToList).toHaveBeenCalledWith(
      'PORTFOLIO_VIEWS',
      expect.objectContaining({
        Title: 'Mine prosjekter',
        GtSearchQuery: QUERY,
        GtPortfolioColumnsId: [1, 2],
        GtPortfolioRefinersId: [2],
        GtPortfolioGroupById: 2
      })
    )
    expect(context.props.configuration.views.map((v) => [v.id, v.title])).toEqual([
      [7, 'Alle prosjekter'],
      [12, 'Mine prosjekter']
    ])
    expect(dispatched(context)).toEqual([CHANGE_VIEW.type, SET_VIEW_FORM_PANEL.type])
    expect(context.dispatch).toHaveBeenLastCalledWith(SET_VIEW_FORM_PANEL({ isOpen: false }))
    expect(countedTelemetry().usage).toEqual({ 'PortfolioOverviewWebPart view.saved': 1 })
  })

  it('updates the view it edits, in the list and among the views, and counts it as saved', async () => {
    const { result, context, portalDataService } = formHook(true, 'ProgramProjectOverviewWebPart')
    expect(result.current.isEditing).toBe(true)
    await saveAs(result, { title: 'Alle prosjekter i porteføljen' })
    expect(portalDataService.updateItemInList).toHaveBeenCalledWith(
      'PORTFOLIO_VIEWS',
      7,
      expect.objectContaining({ Title: 'Alle prosjekter i porteføljen', GtSearchQuery: QUERY })
    )
    expect(portalDataService.addItemToList).not.toHaveBeenCalled()
    expect(context.props.configuration.views.map((v) => [v.id, v.title])).toEqual([
      [7, 'Alle prosjekter i porteføljen']
    ])
    expect(dispatched(context)).toEqual([CHANGE_VIEW.type, SET_VIEW_FORM_PANEL.type])
    // The save is one event: the view it then shows is no switch of view.
    expect(countedTelemetry().usage).toEqual({ 'ProgramProjectOverviewWebPart view.saved': 1 })
  })

  it('throws a save the list refuses on to the panel, with nothing shown, closed or counted as saved', async () => {
    // The panel tells of the refusal and counts it by its code (the shared panel's tests).
    const { result, context, portalDataService } = formHook(true)
    portalDataService.updateItemInList.mockImplementationOnce(() =>
      Promise.reject(Object.assign(new Error('Ingen tilgang'), { status: 403 }))
    )
    await expect(
      result.current.list.save({ ...result.current.values, title: 'Ny tittel' }, true)
    ).rejects.toThrow('Ingen tilgang')
    expect(context.dispatch).not.toHaveBeenCalled()
    expect(context.props.configuration.views.map((v) => v.title)).toEqual(['Alle prosjekter'])
    expect(countedTelemetry().usage).toEqual({})
  })

  it('throws a new view the list refuses on in the same way', async () => {
    const { result, context, portalDataService } = formHook(false)
    portalDataService.addItemToList.mockImplementationOnce(() =>
      Promise.reject(Object.assign(new Error('Tjenesten svarer ikke'), { status: 503 }))
    )
    await expect(
      result.current.list.save({ ...result.current.values, title: 'Mine prosjekter' }, false)
    ).rejects.toThrow('Tjenesten svarer ikke')
    expect(context.dispatch).not.toHaveBeenCalled()
    expect(context.props.configuration.views).toHaveLength(1)
    expect(countedTelemetry().usage).toEqual({})
  })

  it('knows when another view is the default, the edited one not counting', () => {
    const isSetElsewhere = (isEditing: boolean, otherViews: any[]) =>
      formHook(isEditing, undefined, otherViews).result.current.list.defaultView.isSetElsewhere
    expect(isSetElsewhere(true, [])).toBe(false)
    expect(isSetElsewhere(true, [{ id: 8, isDefaultView: true }])).toBe(true)
    expect(isSetElsewhere(false, [{ id: 8, isDefaultView: true }])).toBe(true)
    expect(isSetElsewhere(false, [{ id: 8, isDefaultView: false }])).toBe(false)
  })

  it('closes the form when it is dismissed', () => {
    const { result, context } = formHook(false)
    result.current.onDismiss()
    expect(context.dispatch).toHaveBeenCalledWith(SET_VIEW_FORM_PANEL({ isOpen: false }))
  })
})
