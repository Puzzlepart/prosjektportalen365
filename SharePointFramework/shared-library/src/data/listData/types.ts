import type { IWeb } from '@pnp/sp/webs'
import { EditableSPField } from '../../models/EditableSPField'
import type { PortalDataService } from '../../services/PortalDataService/PortalDataService'
import { IListColumn } from '../../types'

/**
 * Which list to read, through which view, and how its rows are narrowed. The dynamic list passes
 * its web part properties, which carry these and more.
 */
export interface IListReadOptions {
  /**
   * The list's title. Without one the read gives no rows and no columns.
   */
  listName?: string

  /**
   * The id of the view whose columns to show; `All Fields` (or none) means every visible field.
   */
  defaultViewId?: string

  /**
   * The title of the view whose columns to show, when there is no `defaultViewId`.
   */
  viewName?: string

  /**
   * Name the columns as the hub's column configuration does (`Prosjektinnholdskolonner`), not as
   * the list's fields do. Defaults to true.
   */
  useProjectContentColumnNames?: boolean

  /**
   * Fields that get a column whether or not the list shows them in its forms, and also when they
   * are read-only (`Created`, a calculated field): the idea module's recommendation and decision,
   * which its dialogs set and the list's forms hide. A field the list does not have gets none.
   */
  alwaysShowFields?: string[]

  /**
   * Keep only the rows whose `GtSiteId` is `siteId`, for a list on the hub shared by projects.
   */
  useSiteIdFiltering?: boolean

  /**
   * The site whose rows `useSiteIdFiltering` keeps.
   */
  siteId?: string
}

/**
 * Where the read gets what it needs: the web the list is in, the hub's portal data service (the
 * list's fields and the column configuration) and the web whose language and term store name the
 * terms. The dynamic list passes its target web and its data adapter's.
 */
export interface IListReadSources {
  /**
   * The web the list is in.
   */
  web: IWeb

  /**
   * Reads the list's fields and the hub's column configuration.
   */
  portalDataService: Pick<
    PortalDataService,
    'isConfigured' | 'getListFields' | 'fetchProjectContentColumns'
  >

  /**
   * The web whose language and term store give the taxonomy columns' labels.
   */
  termStoreWeb: IWeb
}

/**
 * A list's rows and metadata, as the list read gives them: what a table, its filters and the
 * item form need.
 */
export interface IListData {
  /**
   * The rows, each value as a list shows it: a person or a lookup by its title, several values
   * joined, a term by its label.
   */
  listItems: Record<string, any>[]

  /**
   * The columns of the view, named and sized by the hub's column configuration when it has them.
   */
  listColumns: IListColumn[]

  /**
   * Columns that should be hidden by default because they are not present
   * in the configured/source SharePoint view (configured view or default view fallback).
   */
  autoHiddenViewColumns?: string[]

  /**
   * The fields of the chosen view, or else of the list's default view, in the view's order and by
   * their internal names (`Title` for `LinkTitle`): the idea module's overview shows the default
   * view's columns in that order and keeps every column for the idea page. Empty when the view
   * cannot be read.
   */
  viewFieldNames?: string[]

  /**
   * Every field of the list, for the item form.
   */
  fields?: EditableSPField[]

  /**
   * The list's title.
   */
  listTitle?: string

  /**
   * The list's id.
   */
  listId?: string

  /**
   * The list's views that are not hidden.
   */
  views?: Array<{ id: string; title: string; isDefault?: boolean }>

  /**
   * List base template (101 = Document Library)
   */
  baseTemplate?: number

  /**
   * Warning message if Site ID filtering is enabled but GtSiteId field is missing
   */
  siteIdFieldMissing?: boolean
}
