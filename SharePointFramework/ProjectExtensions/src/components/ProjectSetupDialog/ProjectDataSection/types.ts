import { IProjectDataProperties } from 'pp365-shared-library/lib/data'

/** The project's row in the hub's Prosjektdata as the «Prosjektdata» tab shows it. */
export interface IProjectDataView {
  /**
   * The row's fields and values, and whether the user may edit the row. Not set until read.
   */
  data?: IProjectDataProperties

  /**
   * Whether the row could not be read.
   */
  loadFailed: boolean

  /**
   * Reads the row again, after a save.
   */
  reload: () => Promise<void>
}

/** What of the project's data the setup leaves out with the template chosen. */
export interface IUnusedProjectData {
  /**
   * Whether the setup uses none of it, as when no template is applied.
   */
  isAll: boolean

  /**
   * The names of the filled-in fields the template's content type does not have. Empty when the
   * setup uses none of the data: the names would only repeat the tab.
   */
  fieldNames: string[]

  /**
   * The template's name.
   */
  templateName: string
}
