import strings from 'PortfolioWebPartsStrings'
import {
  IViewFormPanelProps,
  IViewFormValues,
  PortfolioOverviewView,
  SPPortfolioOverviewViewItem
} from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { useMemo } from 'react'
import { usePortfolioOverviewContext } from '../context'
import { CHANGE_VIEW, SET_VIEW_FORM_PANEL } from '../reducer'

/**
 * The portfolio overview's view panel, as the shared `ViewFormPanel` takes it: the rows of
 * «Porteføljevisninger», with a sort order, the default view (one view at a time) and the
 * personal view. A new view gets the columns, refiners and grouping of the view it is made from;
 * an edited one keeps them. A saved view is shown, the form closes, and the save is counted for
 * usage statistics, once, for the web part the overview is in; a save the list refuses throws on
 * to the panel, which tells of it and counts it by its code.
 */
export function useViewFormPanel(): IViewFormPanelProps | undefined {
  const context = usePortfolioOverviewContext()
  const telemetry = useTelemetry()
  const edited = context?.state.viewForm?.view
  const values = useMemo<IViewFormValues>(() => {
    const view = edited ?? new PortfolioOverviewView().createDefault('', context?.state.currentView)
    return {
      title: view.title ?? '',
      sortOrder: view.sortOrder,
      searchQuery: view.searchQuery ?? '',
      iconName: view.iconName ?? '',
      isDefaultView: view.isDefaultView,
      isPersonalView: view.isPersonal
    }
  }, [context?.state.viewForm, context?.state.currentView])
  if (!context) return undefined

  /**
   * Writes the view to `PORTFOLIO_VIEWS`, shows it, counts it and closes the form.
   */
  const save = async (view: IViewFormValues, isEditing: boolean) => {
    const { currentView } = context.state
    const viewSettings = {
      GtPortfolioColumnsId: currentView.columnIds,
      GtPortfolioRefinersId: currentView.refinerIds,
      GtPortfolioGroupById: currentView.groupById,
      GtPortfolioColumnOrder: JSON.stringify(currentView.columnOrder)
    }
    const properties: SPPortfolioOverviewViewItem = {
      Title: view.title,
      GtSortOrder: view.sortOrder,
      GtSearchQuery: view.searchQuery,
      GtPortfolioIsPersonalView: view.isPersonalView,
      GtPortfolioIsDefaultView: view.isDefaultView,
      GtPortfolioFabricIcon: view.iconName
    }
    if (isEditing) {
      await context.props.dataAdapter.portalDataService.updateItemInList(
        'PORTFOLIO_VIEWS',
        currentView.id as number,
        properties
      )
      const updatedView = new PortfolioOverviewView({
        ...properties,
        ...viewSettings,
        Id: currentView.id as number
      }).configure(currentView.columns)
      const index = context.props.configuration.views.findIndex((v) => v.id === currentView.id)
      if (index !== -1) context.props.configuration.views[index] = updatedView
      context.dispatch(CHANGE_VIEW(updatedView))
    } else {
      const added = await context.props.dataAdapter.portalDataService.addItemToList(
        'PORTFOLIO_VIEWS',
        { ...properties, ...viewSettings }
      )
      const newView = new PortfolioOverviewView({
        ...properties,
        ...viewSettings,
        Id: added.Id
      }).configure(currentView.columns)
      context.props.configuration.views.push(newView)
      context.dispatch(CHANGE_VIEW(newView))
    }
    // The list has taken the view by now: a save it refused never gets here.
    telemetry.track('view.saved')
    context.dispatch(SET_VIEW_FORM_PANEL({ isOpen: false }))
  }

  return {
    open: !!context.state.viewForm?.isOpen,
    isEditing: !!edited,
    values,
    list: {
      save,
      searchQueryDescription: strings.PortfolioViewSearchQueryDescription,
      sortOrder: true,
      defaultView: {
        isSetElsewhere: (context.props.configuration?.views ?? []).some(
          (v) => v.isDefaultView && v.id !== edited?.id
        )
      },
      personalView: true
    },
    onDismiss: () => context.dispatch(SET_VIEW_FORM_PANEL({ isOpen: false }))
  }
}
