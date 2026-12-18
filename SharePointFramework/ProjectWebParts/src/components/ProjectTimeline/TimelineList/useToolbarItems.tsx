import strings from 'ProjectWebPartsStrings'
import { ItemFieldValues, ListMenuItem, format, useListItemActions } from 'pp365-shared-library'
import { useContext, useMemo } from 'react'
import resource from 'SharedResources'
import { ProjectTimelineContext } from '../context'

/**
 * What the timeline list's commands act on: the hub's list through the shared hook, the rows the
 * user selected, and the filter panel.
 */
export interface ITimelineListCommandsOptions {
  /**
   * Adds, updates and deletes the timeline content (the shared `useListItemActions`).
   */
  actions: Pick<ReturnType<typeof useListItemActions>, 'addItem' | 'updateItem' | 'deleteItems'>

  /**
   * The rows the user selected.
   */
  selectedItems: Record<string, any>[]

  /**
   * Opens or closes the filter panel.
   */
  toggleFilterPanel: () => void
}

/**
 * Builds timeline-item creation, editing and deletion commands from the current selection, and
 * the filter panel's button.
 *
 * New items: the shared hook sets the project and the template's content type.
 * Edit items: Preserves the original ContentTypeId to prevent accidental changes.
 * Delete items: asked about first, and the outcome told, by the shared hook.
 */
export function useToolbarItems({
  actions,
  selectedItems,
  toggleFilterPanel
}: ITimelineListCommandsOptions) {
  const context = useContext(ProjectTimelineContext)

  /** Closes the editor, clears selection and requests fresh timeline data. */
  const dismissPanel = () => {
    context.setState({
      selectedItems: [],
      refetch: new Date().getTime(),
      panel: null
    })
  }

  const milestoneTypeNames = useMemo(() => {
    return (
      context.state.timelineConfig
        ?.filter(
          (config) =>
            config.elementType === resource.TimelineConfiguration_Diamond_ElementType ||
            config.elementType === resource.TimelineConfiguration_Triangle_ElementType
        )
        .map((config) => config.title) || []
    )
  }, [context.state.timelineConfig])

  const fieldsWithDescriptions = useMemo(() => {
    if (!context.state.data?.fields || milestoneTypeNames.length === 0) {
      return context.state.data?.fields
    }
    return context.state.data.fields.map((field) => {
      if (field.internalName === 'GtEndDate') {
        const clone = Object.create(
          Object.getPrototypeOf(field),
          Object.getOwnPropertyDescriptors(field)
        )
        clone.description = format(
          strings.TimelineEndDateMilestoneDescription,
          milestoneTypeNames.join(', ')
        )
        return clone
      }
      return field
    })
  }, [context.state.data?.fields, milestoneTypeNames])

  const allowedLookupValues = {
    GtTimelineTypeLookup: context.state.timelineConfig?.map((config) => config.title) || []
  }

  const menuItems = useMemo<ListMenuItem[]>(
    () => [
      new ListMenuItem(strings.NewItemLabel, strings.NewItemLabel).setIcon('Add').setOnClick(() => {
        context.setState({
          panel: {
            headerText: strings.NewTimelineContentText,
            fields: fieldsWithDescriptions,
            allowedLookupValues,
            submit: {
              onSubmit: async ({ properties }) => {
                await actions.addItem(properties)
                dismissPanel()
              }
            }
          }
        })
      }),
      new ListMenuItem(strings.EditItemLabel, strings.EditItemLabel)
        .setIcon('Edit')
        .setDisabled(selectedItems.length !== 1)
        .setOnClick(() => {
          const selectedItem = selectedItems[0]
          const fieldValues = new ItemFieldValues(selectedItem)
          context.setState({
            panel: {
              headerText: strings.EditTimelineContentText,
              fields: fieldsWithDescriptions,
              fieldValues,
              allowedLookupValues,
              submit: {
                onSubmit: async ({ properties }) => {
                  await actions.updateItem(fieldValues.id, {
                    ...properties,
                    ...(selectedItem?.ContentTypeId && {
                      ContentTypeId: selectedItem.ContentTypeId
                    })
                  })
                  dismissPanel()
                }
              }
            }
          })
        })
    ],
    [selectedItems, context.state.timelineConfig, fieldsWithDescriptions, actions]
  )

  /** Deletes the selected rows once the user has said yes, and fetches the list again. */
  const deleteSelected = async () => {
    const deleted = await actions.deleteItems(selectedItems)
    if (deleted.length > 0) context.setState({ selectedItems: [], refetch: new Date().getTime() })
  }

  const farMenuItems = useMemo<ListMenuItem[]>(
    () => [
      new ListMenuItem(strings.DeleteItemLabel, strings.DeleteItemLabel)
        .setIcon('Delete')
        .setDisabled(selectedItems.length === 0)
        .setOnClick(() => {
          void deleteSelected()
        }),
      new ListMenuItem(null, strings.DynamicList.ShowHideFilters)
        .setIcon('Filter')
        .setOnClick(toggleFilterPanel)
    ],
    [selectedItems, actions, toggleFilterPanel]
  )

  return { menuItems, farMenuItems }
}
