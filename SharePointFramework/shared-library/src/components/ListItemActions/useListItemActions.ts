import '@pnp/sp/items'
import '@pnp/sp/lists'
import strings from 'SharedLibraryStrings'
import { useCallback } from 'react'
import { useTelemetry } from '../../telemetry/TelemetryContext'
import { format } from '../../util/format'
import { useConfirmationDialog } from '../ConfirmDialog/useConfirmationDialog'
import { IListItemActionsOptions } from './types'

/**
 * Adds, updates and deletes a list's items, as the list experiences do (the dynamic list, the
 * idea module): a new item gets `newItemProperties` beside the form's fields; a deletion is asked
 * about first in the shared `ConfirmDialog` (the browser's own `confirm` was a native dialog in a
 * Fluent page), and its outcome told through `notify`. A failure is counted once for usage
 * statistics, by its code: a failed save is thrown on, for the form that called to show, and a
 * failed deletion is told.
 *
 * Render `confirmDialog` where the list renders its dialogs.
 */
export function useListItemActions(options: IListItemActionsOptions) {
  const { web, listName, newItemProperties, notify } = options
  const telemetry = useTelemetry()
  const [confirmDialog, getConfirmResponse] = useConfirmationDialog()

  /**
   * Adds an item with the form's fields and `newItemProperties`, and gives its id.
   */
  const addItem = useCallback(
    async (properties: Record<string, any>): Promise<number> => {
      try {
        const result = await web.lists
          .getByTitle(listName)
          .items.add({ ...properties, ...newItemProperties })
        return result?.ID ?? result?.Id
      } catch (error) {
        telemetry.trackError(error)
        throw error
      }
    },
    [web, listName, newItemProperties, telemetry]
  )

  /**
   * Updates an item with the form's fields.
   */
  const updateItem = useCallback(
    async (itemId: number, properties: Record<string, any>): Promise<void> => {
      try {
        await web.lists.getByTitle(listName).items.getById(itemId).update(properties)
      } catch (error) {
        telemetry.trackError(error)
        throw error
      }
    },
    [web, listName, telemetry]
  )

  /**
   * Asks whether to delete the items, deletes them, and tells how many were deleted, or why the
   * deletion failed. Gives the ids of the items deleted: none when the user said no, closed the
   * dialog or the deletion failed.
   */
  const deleteItems = useCallback(
    async (items: Array<Record<string, any>>): Promise<number[]> => {
      const toDelete = items.filter((item) => item?.Id)
      if (!toDelete.length) return []
      const count = toDelete.length
      const answer = await getConfirmResponse({
        title: strings.ListDeleteConfirmTitle,
        subText: format(
          count === 1 ? strings.ListDeleteConfirmText : strings.ListDeleteConfirmTextMultiple,
          count
        ),
        responses: [
          [strings.ListDeleteButton, true, true],
          [strings.ListCancelButton, false]
        ]
      })
      if (answer !== true) return []
      const list = web.lists.getByTitle(listName)
      try {
        await Promise.all(toDelete.map((item) => list.items.getById(item.Id).delete()))
      } catch (error) {
        telemetry.trackError(error)
        notify?.('error', strings.ListDeleteFailed, error?.message)
        return []
      }
      notify?.(
        'success',
        count === 1 ? strings.ListItemDeleted : format(strings.ListItemsDeleted, count)
      )
      return toDelete.map((item) => item.Id)
    },
    [web, listName, notify, telemetry, getConfirmResponse]
  )

  return { addItem, updateItem, deleteItems, confirmDialog } as const
}
