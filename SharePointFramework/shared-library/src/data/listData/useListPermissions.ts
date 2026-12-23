import '@pnp/sp/lists'
import '@pnp/sp/security'
import { PermissionKind } from '@pnp/sp/security'
import type { IWeb } from '@pnp/sp/webs'
import { useEffect, useState } from 'react'
import { useTelemetry } from '../../telemetry/TelemetryContext'

/**
 * What the current user may do with a list's items.
 */
export interface IListPermissions {
  canAdd: boolean

  canEdit: boolean

  canDelete: boolean

  /**
   * Whether the first answer is still to come: until then, nothing is allowed.
   */
  isLoading: boolean
}

/** Nothing allowed. */
const NONE = { canAdd: false, canEdit: false, canDelete: false }

/**
 * Whether the current user may add, edit and delete items in the list, as SharePoint answers for
 * the list. Nothing is allowed while the first answer is to come, without a list, or when
 * SharePoint cannot answer; that failure is counted once for usage statistics.
 *
 * @param web The web the list is in
 * @param listName The list's title
 */
export function useListPermissions(web: IWeb | undefined, listName?: string): IListPermissions {
  const telemetry = useTelemetry()
  const [permissions, setPermissions] = useState<IListPermissions>({ ...NONE, isLoading: true })

  useEffect(() => {
    if (!web || !listName) {
      setPermissions({ ...NONE, isLoading: false })
      return undefined
    }
    // An answer for a list that has been changed since is dropped.
    let current = true
    const list = web.lists.getByTitle(listName)
    Promise.all([
      list.currentUserHasPermissions(PermissionKind.AddListItems),
      list.currentUserHasPermissions(PermissionKind.EditListItems),
      list.currentUserHasPermissions(PermissionKind.DeleteListItems)
    ]).then(
      ([canAdd, canEdit, canDelete]) => {
        if (current) setPermissions({ canAdd, canEdit, canDelete, isLoading: false })
      },
      (error) => {
        telemetry.trackError(error)
        if (current) setPermissions({ ...NONE, isLoading: false })
      }
    )
    return () => {
      current = false
    }
  }, [web, listName])

  return permissions
}
