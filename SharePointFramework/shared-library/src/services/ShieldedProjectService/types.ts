import { IList } from '@pnp/sp/lists'

/** What `ShieldedProjectService.ensureList` is asked for: a list of the project site's own. */
export type EnsureProjectDataListParams = {
  /**
   * Title of the list, the same as the hub list it replaces for a shielded project.
   */
  listName: string

  /**
   * List template: `100` for a list, `101` for a document library.
   */
  template: 100 | 101

  /**
   * The hub content type the list's items get, created on the project site with the same ID and
   * fields. Without it, the list keeps the default content type of its template.
   */
  contentTypeId?: string

  /**
   * Whether the list is hidden: by default it is, as the hub's lists for the archive log and the
   * status reports' attachments are. Search leaves the items of a hidden list out, so the lists
   * the portfolio finds a shielded project's data in by search are not hidden: the project
   * properties and the status reports, as the hub's lists for them are not.
   */
  hidden?: boolean

  /**
   * Whether the list also gets the fields the hub list has given its own copy of the content type
   * beyond the content type's own, such as those PP-assistenten writes its analysis of a status
   * report to. The fields of the hub list's other content types are other templates', and are
   * left out.
   */
  includeHubListFields?: boolean

  /**
   * Whether the columns a list that was there already has of its own for fields of the content
   * type are replaced by site columns of the project site, with their values
   * (`ShieldedProjectService.replaceListColumns`). Search gives the portfolio a field's values
   * only where the field was added from a site column, and the properties list of a project
   * shielded after it was set up has columns of its own.
   */
  replaceListColumns?: boolean

  /**
   * Names of the project site's groups that get read access to the list, such as the group for
   * insight into shielded projects.
   */
  readerGroupNames?: string[]

  /**
   * Progress function, given the field being added.
   */
  progressFunc?: (progress: string) => void
}

/** What `ShieldedProjectService.ensureList` gives back. */
export type EnsureProjectDataListResult = {
  /**
   * The list on the project site.
   */
  list: IList

  /**
   * Whether the list was created now.
   */
  created: boolean

  /**
   * The ID of the list's own copy of `contentTypeId`, for the items' `ContentTypeId`.
   */
  listContentTypeId?: string
}
