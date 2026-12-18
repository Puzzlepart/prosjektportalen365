import { act, renderHook } from '@testing-library/react'
import { DataSource } from 'pp365-shared-library'
import { TelemetryProvider } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import React, { FC, PropsWithChildren } from 'react'
import { PortfolioAggregationContext } from '../context'
import { SET_VIEW_FORM_PANEL } from '../reducer'
import { useViewFormPanel } from './useViewFormPanel'

/**
 * The aggregated overview's view panel as the shared one takes it: a new view starts from the view
 * shown; a new view (a data source) is added to the data sources with the columns of the view it
 * was made from, an edited one is updated, and the form closes with the view. A save the list
 * refuses is thrown on to the shared panel, which tells of it and counts it (its tests). The
 * contract gives the aggregated overview no event for a saved view, so a save counts none.
 */
const QUERY = 'ContentTypeId:0x010088578E7470CC4AA68D5663464831070209* GtDeliveryStatusOWSCHCS:*'

/**
 * The panel's props in an overview that shows `Alle leveranser`, open for a new view or to edit
 * the one shown.
 *
 * @param isEditing Whether the form edits the view shown
 */
function formHook(isEditing: boolean) {
  const view = new DataSource({
    Id: 1,
    Title: 'Alle leveranser',
    GtSearchQuery: QUERY,
    GtProjectContentColumnsId: [2, 3],
    GtProjectContentRefinersId: [3],
    GtProjectContentGroupById: 3
  })
  const portalDataService = {
    updateItemInList: jest.fn((..._args: unknown[]) => Promise.resolve()),
    addItemToList: jest.fn((..._args: unknown[]) => Promise.resolve({ Id: 9 }))
  }
  const context = {
    props: {
      dataAdapter: { portalDataService },
      dataSourceCategory: 'Leveranser',
      configuration: { level: 'Portefølje' }
    },
    state: { currentView: view, viewForm: isEditing ? { isOpen: true, view } : { isOpen: true } },
    dispatch: jest.fn()
  } as any
  const WebPart: FC<PropsWithChildren> = ({ children }) => (
    <TelemetryProvider component='PortfolioAggregationWebPart'>
      <PortfolioAggregationContext.Provider value={context}>
        {children}
      </PortfolioAggregationContext.Provider>
    </TelemetryProvider>
  )
  const { result } = renderHook(() => useViewFormPanel(), { wrapper: WebPart })
  return { result, context, portalDataService }
}

/** Saves the view the panel opened with, changed as given. */
const saveAs = (result: any, changes: Record<string, any>) =>
  act(() =>
    result.current.list.save({ ...result.current.values, ...changes }, result.current.isEditing)
  )

beforeEach(() => startTestTelemetry())

describe('useViewFormPanel (aggregated overview)', () => {
  it("starts a new view from the view shown, and shows the data source's category and level", () => {
    const { result } = formHook(false)
    expect(result.current.isEditing).toBe(false)
    expect(result.current.values).toEqual({ title: '', searchQuery: QUERY, iconName: 'AppsList' })
    expect(result.current.list.dataSource).toEqual({ category: 'Leveranser', level: 'Portefølje' })
    expect(formHook(true).result.current.values).toMatchObject({ title: 'Alle leveranser' })
  })

  it('adds a new view with the columns of the view it was made from, and closes the form with it', async () => {
    const { result, context, portalDataService } = formHook(false)
    await saveAs(result, { title: 'Mine leveranser' })
    expect(portalDataService.addItemToList).toHaveBeenCalledWith('DATA_SOURCES', {
      Title: 'Mine leveranser',
      GtSearchQuery: QUERY,
      GtIconName: 'AppsList',
      GtProjectContentColumnsId: [2, 3],
      GtProjectContentRefinersId: [3],
      GtProjectContentGroupById: 3,
      GtDataSourceCategory: 'Leveranser',
      GtDataSourceLevel: ['Portefølje']
    })
    const [[action]] = context.dispatch.mock.calls
    expect(action.type).toBe(SET_VIEW_FORM_PANEL.type)
    expect(action.payload).toMatchObject({
      isOpen: false,
      submitAction: 'add',
      view: { id: 9, title: 'Mine leveranser' }
    })
    expect(countedTelemetry()).toEqual({ usage: {}, errors: {}, timings: {} })
  })

  it('updates the view it edits, and closes the form with it', async () => {
    const { result, context, portalDataService } = formHook(true)
    expect(result.current.isEditing).toBe(true)
    await saveAs(result, { title: 'Alle leveranser i porteføljen' })
    expect(portalDataService.updateItemInList).toHaveBeenCalledWith(
      'DATA_SOURCES',
      1,
      expect.objectContaining({ Title: 'Alle leveranser i porteføljen', GtSearchQuery: QUERY })
    )
    const [[action]] = context.dispatch.mock.calls
    expect(action.payload).toMatchObject({
      isOpen: false,
      submitAction: 'edit',
      view: { id: 1, title: 'Alle leveranser i porteføljen' }
    })
    expect(countedTelemetry()).toEqual({ usage: {}, errors: {}, timings: {} })
  })

  it('throws a save the list refuses on to the panel, with the form left open', async () => {
    const { result, context, portalDataService } = formHook(true)
    portalDataService.updateItemInList.mockImplementationOnce(() =>
      Promise.reject(Object.assign(new Error('Ingen tilgang'), { status: 403 }))
    )
    await expect(
      result.current.list.save({ ...result.current.values, title: 'Ny tittel' }, true)
    ).rejects.toThrow('Ingen tilgang')
    expect(context.dispatch).not.toHaveBeenCalled()
  })

  it('throws a new view the list refuses on in the same way', async () => {
    const { result, context, portalDataService } = formHook(false)
    portalDataService.addItemToList.mockImplementationOnce(() =>
      Promise.reject(Object.assign(new Error('Tjenesten svarer ikke'), { status: 503 }))
    )
    await expect(
      result.current.list.save({ ...result.current.values, title: 'Mine leveranser' }, false)
    ).rejects.toThrow('Tjenesten svarer ikke')
    expect(context.dispatch).not.toHaveBeenCalled()
  })

  it('closes the form when it is dismissed', () => {
    const { result, context } = formHook(false)
    result.current.onDismiss()
    expect(context.dispatch).toHaveBeenCalledWith(SET_VIEW_FORM_PANEL({ isOpen: false }))
  })
})
