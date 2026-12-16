import strings from 'PortfolioWebPartsStrings'
import {
  DataSource,
  IViewFormPanelProps,
  IViewFormValues,
  SPDataSourceItem
} from 'pp365-shared-library'
import { useMemo } from 'react'
import { usePortfolioAggregationContext } from '../context'
import { SET_VIEW_FORM_PANEL } from '../reducer'

/**
 * The aggregated overview's view panel, as the shared `ViewFormPanel` takes it: the rows of
 * «Datakilder» in the web part's category and level, which the panel shows and keeps. A new view
 * gets the columns, refiners and grouping of the view it is made from; the form closes with the
 * saved view. A save the list refuses throws on to the panel, which tells of it and counts it by
 * its code.
 */
export function useViewFormPanel(): IViewFormPanelProps {
  const context = usePortfolioAggregationContext()
  const edited = context.state.viewForm?.view
  const values = useMemo<IViewFormValues>(
    () =>
      edited
        ? { title: edited.title, searchQuery: edited.searchQuery, iconName: edited.iconName }
        : {
            title: '',
            searchQuery: context.state.currentView?.searchQuery ?? '',
            iconName: 'AppsList'
          },
    [context.state.viewForm, context.state.currentView]
  )

  /**
   * Writes the view to `DATA_SOURCES` and closes the form with it.
   */
  const save = async (view: IViewFormValues, isEditing: boolean) => {
    const { currentView } = context.state
    const properties: SPDataSourceItem = {
      Title: view.title,
      GtSearchQuery: view.searchQuery,
      GtIconName: view.iconName
    }
    if (isEditing) {
      await context.props.dataAdapter.portalDataService.updateItemInList(
        'DATA_SOURCES',
        currentView.id as number,
        properties
      )
      context.dispatch(
        SET_VIEW_FORM_PANEL({
          isOpen: false,
          submitAction: 'edit',
          view: currentView.update(properties)
        })
      )
    } else {
      const newProperties: SPDataSourceItem = {
        ...properties,
        GtProjectContentColumnsId: currentView.columnIds,
        GtProjectContentRefinersId: currentView.refinerIds,
        GtProjectContentGroupById: currentView.groupById,
        GtDataSourceCategory: context.props.dataSourceCategory,
        GtDataSourceLevel: [context.props.configuration?.level]
      }
      const added = await context.props.dataAdapter.portalDataService.addItemToList(
        'DATA_SOURCES',
        newProperties
      )
      context.dispatch(
        SET_VIEW_FORM_PANEL({
          isOpen: false,
          submitAction: 'add',
          view: new DataSource({ ...newProperties, Id: added.Id }, currentView.columns)
        })
      )
    }
  }

  return {
    open: !!context.state.viewForm?.isOpen,
    isEditing: !!edited,
    values,
    list: {
      save,
      searchQueryDescription: strings.PortfolioAggregationViewSearchQueryDescription,
      dataSource: {
        category: context.props.dataSourceCategory,
        level: context.props.configuration?.level
      }
    },
    onDismiss: () => context.dispatch(SET_VIEW_FORM_PANEL({ isOpen: false }))
  }
}
