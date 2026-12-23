import { ToastIntent } from '@fluentui/react-components'
import type { IWeb } from '@pnp/sp/webs'

/**
 * Where a list's items are added, updated and deleted, and how the outcome is told.
 */
export interface IListItemActionsOptions {
  /**
   * The web the list is in.
   */
  web: IWeb

  /**
   * The list's title.
   */
  listName: string

  /**
   * Fields set on every new item besides those the form gives (the dynamic list's site id
   * fields, on a list on the hub shared by projects).
   */
  newItemProperties?: Record<string, any>

  /**
   * Tells what a deletion did, or why it failed: a toast in the web part's toaster.
   */
  notify?: (intent: ToastIntent, title: string, body?: string) => void
}
