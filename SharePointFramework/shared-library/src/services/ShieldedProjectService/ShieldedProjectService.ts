import { Logger, LogLevel } from '@pnp/logging'
import { IList } from '@pnp/sp/lists'
import '@pnp/sp/presets/all'
import { IWeb } from '@pnp/sp/webs'
import strings from 'SharedLibraryStrings'
import initJsom, { ExecuteJsomQuery as executeQuery, JsomContext } from 'spfx-jsom'
import { ISPContentType } from '../../interfaces'
import { format, transformFieldXml } from '../../util'
import { getContentTypeLineage, isListContentTypeOf } from './contentTypeLineage'
import {
  addToBackup,
  getListColumnBackupFileName,
  getListColumnReplacements,
  getSchemaAttribute,
  getSiteColumnUnit,
  getValueKey,
  IColumnField,
  IItemValues,
  IListColumnBackup,
  IListColumnReplacement,
  isListColumn,
  ISiteColumnUnit,
  ITermColumnValue,
  IUrlColumnValue,
  IUserColumnValue,
  ListColumnValue,
  normalizeId,
  SiteColumn,
  toListColumnValue
} from './listColumns'
import {
  getFieldLinkChanges,
  getListContentTypeFieldNames,
  getListOwnFields,
  getSiteColumnSchema,
  IFieldLinkSettings,
  IListContentTypeLinks,
  IListFieldSchema
} from './listFields'
import { EnsureProjectDataListParams, EnsureProjectDataListResult } from './types'

/**
 * `SP.ContentTypeCreationInformation` with the ID of the content type to make. SharePoint
 * Online's `sp.js` has `set_id`; the typings (`@types/sharepoint`) are older.
 */
type ContentTypeCreationInformationWithId = SP.ContentTypeCreationInformation & {
  set_id(value: string): void
}

/**
 * `SP.ListItem` with `systemUpdate`, which SharePoint Online's `sp.js` has and the typings lack:
 * it stores the item without a new version, and keeps who changed it last, and when.
 */
type SystemUpdatableListItem = SP.ListItem & { systemUpdate?: () => void }

/**
 * Stores the item without a new version where `sp.js` can, else with one.
 *
 * @param item The list item
 */
function updateWithoutVersion(item: SP.ListItem): void {
  const updatable = item as SystemUpdatableListItem
  if (typeof updatable.systemUpdate === 'function') updatable.systemUpdate()
  else item.update()
}

/**
 * Writes a warning of the replacement of a list's own columns to the log: the setup shows it in
 * its advanced log.
 *
 * @param message The warning
 */
function warnOfReplacement(message: string): void {
  Logger.write(`(ShieldedProjectService) (replaceListColumns) ${message}`, LogLevel.Warning)
}

/** What is read of a field to replace a column of a list's own. */
const COLUMN_FIELD_PROPERTIES = ['Id', 'InternalName', 'Title', 'TypeAsString', 'SchemaXml']

/** What the steps of replacing a list's own columns share. */
interface IReplacementContext {
  listName: string
  listId: string
  list: IList
  jsomContext: JsomContext
  spList: SP.List
  backup: IListColumnBackup
  /** Where the backup is, server relative. */
  backupUrl: string
  /** Internal names of the project site's site columns, added to as they are made. */
  siteFieldNames: Set<string>
}

/**
 * How the replacement of one column went: `replaced`; `left` as it was; `restored` with its values
 * after a failure, which stops the replacement; or `failed` with values that are in the backup
 * only, which stops it and keeps the backup.
 */
type ReplacementOutcome = 'replaced' | 'left' | 'restored' | 'failed'

/**
 * What a step failed with, as text for the log. A JSOM query rejects with `{ sender, args }`,
 * which has no `message`: SharePoint's own is in `args`.
 *
 * @param error The caught value
 */
function failureText(error: any): string {
  return error?.message ?? error?.args?.get_message?.() ?? String(error)
}

/** A hub field, as much of it as it takes to give a list on the project site the same field. */
type HubField = Pick<IListFieldSchema, 'InternalName' | 'Title' | 'SchemaXml'>

/** A site column of the hub, as much of it as it takes to make the project site the same one. */
type HubSiteColumn = Pick<IListFieldSchema, 'InternalName' | 'SchemaXml'>

/**
 * What a field's schema says of the list it was read from, beside what `transformFieldXml` takes
 * out by itself. A site column made from the schema has none of it.
 */
const LIST_FIELD_ATTRIBUTES = [
  'Version',
  'SourceID',
  'Required',
  'WebId',
  'List',
  'ColName',
  'ColName2',
  'RowOrdinal',
  'RowOrdinal2'
]

/**
 * Sets up the lists a shielded project keeps its project data in, on its own site: the lists have
 * the titles of the hub lists they replace, and their items the hub's content types, created on
 * the project site with the same IDs and fields. The portfolio's searches for those content
 * types then find the items, trimmed to who has access to the project. Every step can be run
 * again: what is there already is kept.
 */
export class ShieldedProjectService {
  /** The hub's site columns, read when the first site column is to be made (`_getHubSiteColumns`). */
  private _hubSiteColumns: Promise<HubSiteColumn[]>

  /**
   * @param _hubWeb The hub, where the content types are read
   * @param _projectWeb The project site
   * @param _projectUrl Absolute URL of the project site (for JSOM)
   */
  constructor(
    private _hubWeb: IWeb,
    private _projectWeb: IWeb,
    private _projectUrl: string
  ) {}

  /**
   * Ensures the list on the project site, with the hub content type and its fields, and read
   * access for the given groups. A list without items is given the content type as a new one is:
   * the setup makes the list for status reports empty, ahead of the rest.
   *
   * @param params Parameters
   */
  public async ensureList(
    params: EnsureProjectDataListParams
  ): Promise<EnsureProjectDataListResult> {
    const { list, created } = await this._projectWeb.lists.ensure(
      params.listName,
      '',
      params.template,
      !!params.contentTypeId,
      {
        Hidden: params.hidden ?? true,
        EnableVersioning: true,
        ...(params.template === 100 ? { EnableAttachments: false } : {})
      }
    )
    let listContentTypeId: string
    if (params.contentTypeId) {
      await this.ensureContentType(params.contentTypeId)
      const isNew = created || (await this._hasNoItems(list))
      listContentTypeId = await this._bindContentType(list, params.contentTypeId, isNew)
      // Before the fields are linked to the content type: a replaced column lost its links.
      if (params.replaceListColumns && !created) {
        await this.replaceListColumns(params.listName, params.contentTypeId, params.progressFunc)
      }
      await this._ensureFields(
        params.listName,
        params.contentTypeId,
        listContentTypeId,
        !!params.includeHubListFields,
        params.progressFunc
      )
    }
    if (params.readerGroupNames?.length > 0) {
      await this.grantRead(list, params.readerGroupNames)
    }
    return { list, created, listContentTypeId }
  }

  /**
   * Ensures the content type on the project site with the ID it has on the hub, after the custom
   * content types it is built on. A content type created here has the hub's name and group; its
   * fields are added to the lists that use it (see `ensureList`).
   *
   * @param contentTypeId Content type ID
   */
  public async ensureContentType(contentTypeId: string): Promise<void> {
    const existing = new Set(
      (await this._projectWeb.contentTypes.select('StringId')<{ StringId: string }[]>()).map(
        ({ StringId }) => StringId.toLowerCase()
      )
    )
    for (const id of getContentTypeLineage(contentTypeId)) {
      if (existing.has(id.toLowerCase())) continue
      const { Name, Description, Group } = await this._hubWeb.contentTypes
        .getById(id)
        .select('Name', 'Description', 'Group')<{
        Name: string
        Description: string
        Group: string
      }>()
      Logger.write(
        `(ShieldedProjectService) (ensureContentType) Adding content type [${Name}] (${id}) to the project site.`,
        LogLevel.Info
      )
      await this._addContentType(id, Name, Description ?? '', Group)
    }
  }

  /**
   * Makes the content type on the project site with the given ID, through JSOM. The REST API
   * (`web.contentTypes.add`) leaves the ID out: it makes a child of Item with an ID of its own,
   * which no list can be given under the hub's ID, and no search for the hub's ID finds.
   *
   * @param id Content type ID, as on the hub
   * @param name Name
   * @param description Description
   * @param group Group
   */
  private async _addContentType(
    id: string,
    name: string,
    description: string,
    group: string
  ): Promise<void> {
    const { jsomContext } = await initJsom(this._projectUrl)
    const information =
      new SP.ContentTypeCreationInformation() as ContentTypeCreationInformationWithId
    // No parent: SharePoint reads it out of the ID, and refuses an ID together with a parent.
    information.set_id(id)
    information.set_name(name)
    information.set_description(description)
    information.set_group(group)
    const created = jsomContext.web.get_contentTypes().add(information)
    jsomContext.clientContext.load(created, 'StringId')
    await executeQuery(jsomContext)
    const storedId = created.get_stringId()
    if (storedId?.toLowerCase() !== id.toLowerCase()) {
      throw new Error(format(strings.ShieldedProjectContentTypeIdErrorText, name, storedId, id))
    }
  }

  /**
   * Gives the groups read access to the list, which then no longer inherits from the project
   * site: the site's own groups keep the access they had.
   *
   * @param list List
   * @param groupNames Names of the project site's groups
   */
  public async grantRead(list: IList, groupNames: string[]): Promise<void> {
    const { HasUniqueRoleAssignments } = await list.select('HasUniqueRoleAssignments')<{
      HasUniqueRoleAssignments: boolean
    }>()
    if (!HasUniqueRoleAssignments) await list.breakRoleInheritance(true, false)
    // Role type 2 is Reader, named after the site's language.
    const reader = await this._projectWeb.roleDefinitions.getByType(2).select('Id')<{
      Id: number
    }>()
    for (const groupName of groupNames) {
      try {
        const group = await this._projectWeb.siteGroups.getByName(groupName).select('Id')<{
          Id: number
        }>()
        await list.roleAssignments.add(group.Id, reader.Id)
      } catch (error) {
        Logger.write(
          `(ShieldedProjectService) (grantRead) Could not give the group [${groupName}] read access: ${failureText(error)}`,
          LogLevel.Warning
        )
      }
    }
  }

  /**
   * Gives the list's items the content type, with the given properties.
   *
   * @param listName Title of the list
   * @param listContentTypeId The list's own copy of the content type
   * @param properties Properties to set on every item
   */
  public async setItemsContentType(
    listName: string,
    listContentTypeId: string,
    properties: Record<string, any> = {}
  ): Promise<void> {
    const list = this._projectWeb.lists.getByTitle(listName)
    const items = await list.items.select('Id', 'ContentTypeId')<
      { Id: number; ContentTypeId: string }[]
    >()
    for (const item of items) {
      await list.items.getById(item.Id).update({
        ...properties,
        ContentTypeId: listContentTypeId
      })
    }
  }

  /**
   * Replaces the columns a list has of its own for fields of the hub's content type by site
   * columns of the project site, with their values. Search gives the portfolio a field's values
   * only where the field was added from a site column. A list made before the project was
   * shielded has columns of its own: the portfolio showed the project without its properties, and
   * a program did not find it among its projects, which it finds by their site ID
   * (`GtSiteIdOWSTEXT`).
   *
   * Before anything is changed, the columns' schemas and the items' values are written to a file
   * in the project site's assets (`getListColumnBackupFileName`). Then, column by column, the site
   * column is made where the site lacks it, the list's own column is removed (SharePoint removes a
   * managed metadata column's hidden note with it), the site column is added, and the values are
   * written back without a new version: people by the ID the site has for them, terms by theirs.
   * Where the site column cannot be added, the column gets its values back as the list's own, and
   * the other columns are left as they are. The file is removed when every value is back. A file
   * a setup that stopped midway left is written back from first, into the fields without a value.
   *
   * Left as they are: lookups, a field the hub's content type hides in its forms (`syncList` keeps
   * it the list's own for any project), and a field whose type differs from the hub's; see
   * `getListColumnReplacements`. The search crawls the properties item again when the setup
   * stores the site's ID and URL on it (`setItemsContentType`), after this.
   *
   * The setup goes on whatever happens here, and a warning says what was left.
   *
   * @param listName Title of the list
   * @param contentTypeId Content type ID, as on the hub
   * @param progressFunc Progress function, given the field being replaced
   *
   * @returns The internal names of the fields that are site columns now
   */
  public async replaceListColumns(
    listName: string,
    contentTypeId: string,
    progressFunc?: (progress: string) => void
  ): Promise<string[]> {
    const replaced: string[] = []
    try {
      await this._replaceListColumns(listName, contentTypeId, replaced, progressFunc)
    } catch (error) {
      warnOfReplacement(
        `Could not replace the columns [${listName}] has of its own by site columns of the project site: ${failureText(error)}`
      )
    }
    return replaced
  }

  /**
   * Adds the content type to the list, and returns the ID of the list's own copy of it. A new
   * list, or one without items, loses the default content type of its template, so the items get
   * this one.
   *
   * @param list List
   * @param contentTypeId Content type ID on the site
   * @param removeOthers Whether to remove the list's other content types
   */
  private async _bindContentType(
    list: IList,
    contentTypeId: string,
    removeOthers: boolean
  ): Promise<string> {
    await list.update({ ContentTypesEnabled: true })
    const isOwn = (id: string) => isListContentTypeOf(id, contentTypeId)
    const getIds = async () =>
      (await list.contentTypes.select('StringId')<{ StringId: string }[]>()).map(
        ({ StringId }) => StringId
      )
    let ids = await getIds()
    if (!ids.some(isOwn)) {
      await list.contentTypes.addAvailableContentType(contentTypeId)
      ids = await getIds()
    }
    const listContentTypeId = ids.find(isOwn)
    if (removeOthers) {
      // Folders keep their content type.
      for (const id of ids.filter((id) => !isOwn(id) && !id.startsWith('0x0120'))) {
        try {
          await list.contentTypes.getById(id).delete()
        } catch (error) {
          Logger.write(
            `(ShieldedProjectService) (_bindContentType) Could not remove content type ${id}: ${failureText(error)}`,
            LogLevel.Warning
          )
        }
      }
    }
    return listContentTypeId
  }

  /**
   * Whether the list has no items, folders included.
   *
   * @param list List
   */
  private async _hasNoItems(list: IList): Promise<boolean> {
    const { ItemCount } = await list.select('ItemCount')<{ ItemCount: number }>()
    return ItemCount === 0
  }

  /**
   * Gives the list the fields of the hub content type, and of what the hub list has given its own
   * copy of it, linked to the list's copy of the content type.
   *
   * A field is added from a site column of the project site, made from the hub's site column
   * where the site lacks one. Search gives the portfolio a list field's values (`…OWSTEXT` and
   * the like) only when the field was added from a site column: a column made on the list itself
   * is indexed without them.
   *
   * SharePoint links a field it adds to a list to the list's default content type by itself, and
   * a taxonomy field's hidden companions with it. The links are therefore read after the fields
   * are added, only the missing ones are made, and a link SharePoint refuses is warned of only
   * where the field is still not linked afterwards.
   *
   * Last, the list's copy of the content type is given what the hub's content type says of each
   * field: whether its forms hide it, and require it (`_applyFieldLinkSettings`).
   *
   * @param listName Title of the list
   * @param contentTypeId Content type ID
   * @param listContentTypeId The list's own copy of the content type
   * @param includeHubListFields Whether to take what the hub list has given its copy too
   * @param progressFunc Progress function
   */
  private async _ensureFields(
    listName: string,
    contentTypeId: string,
    listContentTypeId: string,
    includeHubListFields: boolean,
    progressFunc?: (progress: string) => void
  ): Promise<void> {
    const [hubContentType, siteFields, listFields, { jsomContext }] = await Promise.all([
      this._hubWeb.contentTypes
        .getById(contentTypeId)
        .select(
          'Fields/InternalName',
          'Fields/Title',
          'Fields/SchemaXml',
          'FieldLinks/Name',
          'FieldLinks/Hidden',
          'FieldLinks/Required'
        )
        .expand('Fields', 'FieldLinks')<ISPContentType>(),
      this._projectWeb.fields.select('InternalName')<{ InternalName: string }[]>(),
      this._projectWeb.lists.getByTitle(listName).fields.select('InternalName')<
        { InternalName: string }[]
      >(),
      initJsom(this._projectUrl, { loadTaxonomy: true })
    ])
    const fields: HubField[] = [
      ...hubContentType.Fields,
      ...(includeHubListFields
        ? await this._getHubListOwnFields(
            listName,
            contentTypeId,
            hubContentType.Fields.map(({ InternalName }) => InternalName)
          )
        : [])
    ]
    const spList = jsomContext.web.get_lists().getByTitle(listName)
    const onSite = new Set(siteFields.map(({ InternalName }) => InternalName))
    const inList = new Set(listFields.map(({ InternalName }) => InternalName))

    for (const field of fields) {
      if (inList.has(field.InternalName)) continue
      try {
        progressFunc?.(field.Title)
        await this._addListField(jsomContext, spList, field, onSite)
        inList.add(field.InternalName)
      } catch (error) {
        Logger.write(
          `(ShieldedProjectService) (_ensureFields) Could not add the field [${field.InternalName}] to [${listName}]: ${failureText(error)}`,
          LogLevel.Warning
        )
      }
    }

    const listContentType = spList.get_contentTypes().getById(listContentTypeId)
    let links = await this._loadFieldLinks(jsomContext, listContentType)
    const refused: { field: HubField; error: unknown }[] = []
    let linkedAny = false
    for (const field of fields) {
      if (links.has(field.InternalName) || !inList.has(field.InternalName)) continue
      try {
        progressFunc?.(field.Title)
        const link = new SP.FieldLinkCreationInformation()
        link.set_field(spList.get_fields().getByInternalNameOrTitle(field.InternalName))
        listContentType.get_fieldLinks().add(link)
        listContentType.update(false)
        await executeQuery(jsomContext)
        linkedAny = true
      } catch (error) {
        refused.push({ field, error })
      }
    }
    if (linkedAny || refused.length > 0) {
      links = await this._loadFieldLinks(jsomContext, listContentType)
    }
    for (const { field, error } of refused) {
      // Linked along with its taxonomy field, and refused a second link: nothing is missing.
      if (links.has(field.InternalName)) continue
      Logger.write(
        `(ShieldedProjectService) (_ensureFields) Could not give the content type of [${listName}] the field [${field.InternalName}]: ${failureText(error)}`,
        LogLevel.Warning
      )
    }
    await this._applyFieldLinkSettings(
      jsomContext,
      listName,
      listContentType,
      links,
      hubContentType.FieldLinks
    )
  }

  /**
   * The field links of a list's copy of a content type as they are now, by the name of the field.
   *
   * @param jsomContext The project site's JSOM context
   * @param listContentType The list's copy of the content type
   */
  private async _loadFieldLinks(
    jsomContext: JsomContext,
    listContentType: SP.ContentType
  ): Promise<Map<string, SP.FieldLink>> {
    const fieldLinks = listContentType.get_fieldLinks()
    jsomContext.clientContext.load(fieldLinks)
    await executeQuery(jsomContext)
    const links = new Map<string, SP.FieldLink>()
    const enumerator = fieldLinks.getEnumerator()
    while (enumerator.moveNext()) {
      const link = enumerator.get_current()
      links.set(link.get_name(), link)
    }
    return links
  }

  /**
   * Gives the list's copy of the content type what the hub's content type says of each field it
   * links: whether its forms hide the field, and whether an item must have a value in it. The
   * hub's status report content type hides the title and requires the status fields; a link made
   * on the project site says what the field itself does. The panel a status report is edited in
   * reads the list's copy (`PortalDataService.getStatusReportFields`), so without this it asked
   * for a title and let a report be saved without a status. The links that say the same already
   * are left alone, and the others are changed in one query.
   *
   * @param jsomContext The project site's JSOM context
   * @param listName Title of the list
   * @param listContentType The list's copy of the content type
   * @param links The field links of the list's copy, by the name of the field
   * @param hubLinks The field links of the hub's content type
   */
  private async _applyFieldLinkSettings(
    jsomContext: JsomContext,
    listName: string,
    listContentType: SP.ContentType,
    links: Map<string, SP.FieldLink>,
    hubLinks: IFieldLinkSettings[]
  ): Promise<void> {
    const changes = getFieldLinkChanges(
      hubLinks,
      Array.from(links.values()).map((link) => ({
        Name: link.get_name(),
        Hidden: link.get_hidden(),
        Required: link.get_required()
      }))
    )
    if (changes.length === 0) return
    try {
      for (const { Name, Hidden, Required } of changes) {
        const link = links.get(Name)
        link.set_hidden(Hidden)
        link.set_required(Required)
      }
      listContentType.update(false)
      await executeQuery(jsomContext)
    } catch (error) {
      Logger.write(
        `(ShieldedProjectService) (_applyFieldLinkSettings) Could not give the content type of [${listName}] what the hub's content type says of [${changes.map(({ Name }) => Name).join(', ')}], so its forms hide and require those fields as the fields themselves say: ${failureText(error)}`,
        LogLevel.Warning
      )
    }
  }

  /**
   * The hub's site columns, read once, when the first site column is to be made on the project
   * site. Where they cannot be read, a site column is made from the field as its content type or
   * list has it, and a warning says so.
   */
  private _getHubSiteColumns(): Promise<HubSiteColumn[]> {
    if (!this._hubSiteColumns) {
      this._hubSiteColumns = this._hubWeb.fields
        .select('InternalName', 'SchemaXml')<HubSiteColumn[]>()
        .catch((error): HubSiteColumn[] => {
          Logger.write(
            `(ShieldedProjectService) (_getHubSiteColumns) Could not read the hub's site columns, so a site column of the project site is made from the field as the hub's content type or list has it: ${failureText(error)}`,
            LogLevel.Warning
          )
          return []
        })
    }
    return this._hubSiteColumns
  }

  /**
   * The fields the hub list has given its own copy of the content type beyond the content type's
   * own: on the hub's list for status reports, the columns PP-assistenten writes its analysis of
   * a report to. The setup goes on without them when the hub list cannot be read; running it
   * again adds what is missing.
   *
   * @param listName Title of the list, on the hub and on the project site
   * @param contentTypeId Content type ID
   * @param contentTypeFieldNames Internal names of the content type's own fields
   */
  private async _getHubListOwnFields(
    listName: string,
    contentTypeId: string,
    contentTypeFieldNames: string[]
  ): Promise<IListFieldSchema[]> {
    try {
      const hubList = this._hubWeb.lists.getByTitle(listName)
      const [contentTypes, fields] = await Promise.all([
        hubList.contentTypes.select('StringId', 'FieldLinks/Name').expand('FieldLinks')<
          IListContentTypeLinks[]
        >(),
        hubList.fields
          .filter('Hidden eq false and FromBaseType eq false')
          .select('InternalName', 'Title', 'SchemaXml', 'TypeAsString')<IListFieldSchema[]>()
      ])
      return getListOwnFields(
        fields,
        getListContentTypeFieldNames(contentTypes, contentTypeId),
        contentTypeFieldNames
      )
    } catch (error) {
      Logger.write(
        `(ShieldedProjectService) (_getHubListOwnFields) Could not read what [${listName}] on the hub has given its content type, so the project site's list gets the content type's own fields only: ${failureText(error)}`,
        LogLevel.Warning
      )
      return []
    }
  }

  /**
   * Adds a hub field to the list from a site column of the project site: the site's own where it
   * has one of that name, else one made here from the hub's site column of that name, as the
   * setup's own step for site columns makes them. The hub field's own schema is what its content
   * type or list says of it, and is used only where the hub has no such site column. Where the
   * site column cannot be made, or the list will not take it, the list gets a column of its own
   * from the hub field's schema, as it did before, and a warning says what that costs.
   *
   * @param jsomContext The project site's JSOM context
   * @param spList The list
   * @param field The field on the hub
   * @param siteFieldNames Internal names of the project site's site columns, added to here
   */
  private async _addListField(
    jsomContext: JsomContext,
    spList: SP.List,
    field: HubField,
    siteFieldNames: Set<string>
  ): Promise<void> {
    try {
      if (!siteFieldNames.has(field.InternalName)) {
        await this._ensureSiteColumn(
          {
            InternalName: field.InternalName,
            SchemaXml: getSiteColumnSchema(field, await this._getHubSiteColumns())
          },
          siteFieldNames
        )
      }
      spList
        .get_fields()
        .add(jsomContext.web.get_fields().getByInternalNameOrTitle(field.InternalName))
      await executeQuery(jsomContext)
      return
    } catch (error) {
      Logger.write(
        `(ShieldedProjectService) (_addListField) Could not add [${field.InternalName}] from a site column of the project site, so the list gets a column of its own, whose values search does not give the portfolio: ${failureText(error)}`,
        LogLevel.Warning
      )
    }
    const created = spList
      .get_fields()
      .addFieldAsXml(
        transformFieldXml(field.SchemaXml, { DisplayName: field.InternalName }),
        false,
        SP.AddFieldOptions.addFieldInternalNameHint
      )
    created.set_title(field.Title)
    created.update()
    await executeQuery(jsomContext)
  }

  /**
   * Makes the site column on the project site from the hub's schema, unless the site has one of
   * the name.
   *
   * @param column The hub's site column
   * @param siteFieldNames Internal names of the project site's site columns, added to here
   */
  private async _ensureSiteColumn(column: SiteColumn, siteFieldNames: Set<string>): Promise<void> {
    if (siteFieldNames.has(column.InternalName)) return
    await this._projectWeb.fields.createFieldAsXml(
      transformFieldXml(column.SchemaXml, {}, LIST_FIELD_ATTRIBUTES)
    )
    siteFieldNames.add(column.InternalName)
  }

  /**
   * See `replaceListColumns`. The names of the fields replaced are added to `replaced` as they are.
   *
   * @param listName Title of the list
   * @param contentTypeId Content type ID, as on the hub
   * @param replaced The internal names of the fields replaced
   * @param progressFunc Progress function
   */
  private async _replaceListColumns(
    listName: string,
    contentTypeId: string,
    replaced: string[],
    progressFunc?: (progress: string) => void
  ): Promise<void> {
    const list = this._projectWeb.lists.getByTitle(listName)
    const [{ Id: listId }, { Fields: hubFields }, listFields] = await Promise.all([
      list.select('Id')<{ Id: string }>(),
      this._hubWeb.contentTypes
        .getById(contentTypeId)
        .select(
          ...[...COLUMN_FIELD_PROPERTIES, 'FromBaseType', 'ReadOnlyField'].map(
            (property) => `Fields/${property}`
          )
        )
        .expand('Fields')<{ Fields: IColumnField[] }>(),
      list.fields.select(...COLUMN_FIELD_PROPERTIES, 'CanBeDeleted')<IColumnField[]>()
    ])
    const backupUrl = this._getBackupUrl(listId)
    let backup: IListColumnBackup
    try {
      backup = await this._readBackup(backupUrl)
    } catch (error) {
      warnOfReplacement(
        `Could not read [${backupUrl}], where a setup that stopped midway would have left the values of the columns [${listName}] has of its own, so the columns are left as they are: ${failureText(error)}`
      )
      return
    }
    const inList = new Map(listFields.map((field) => [field.InternalName, field]))
    const hasListColumns = hubFields.some(
      ({ InternalName }) =>
        inList.has(InternalName) && isListColumn(inList.get(InternalName), listId)
    )
    if (!backup && !hasListColumns) return
    const hubSiteColumns = await this._getHubSiteColumns()
    if (hubSiteColumns.length === 0) {
      // Made from what the content type says of a field, a site column can be hidden in every
      // list of the project site (`getSiteColumnSchema`).
      warnOfReplacement(
        `The columns [${listName}] has of its own are left as they are: without the hub's site columns, the project site's could not be made as the hub's.`
      )
      return
    }
    const { replacements, left } = getListColumnReplacements(
      hubFields,
      hubSiteColumns,
      listFields,
      listId
    )
    for (const { field, listField, reason } of left) {
      warnOfReplacement(
        `[${field.InternalName}] stays a column of [${listName}]'s own, whose values search does not give the portfolio: ${
          reason === 'type'
            ? `it is a ${listField.TypeAsString} column in the list, and a ${field.TypeAsString} column on the hub.`
            : 'the hub has no site column for the hidden column that holds its values as text.'
        }`
      )
    }
    if (!backup && replacements.length === 0) return

    const { jsomContext } = await initJsom(this._projectUrl, { loadTaxonomy: true })
    const spList = jsomContext.web.get_lists().getByTitle(listName)
    const context: IReplacementContext = {
      listName,
      listId,
      list,
      jsomContext,
      spList,
      backup: backup ?? {
        created: new Date().toISOString(),
        listId: normalizeId(listId),
        columns: {},
        items: {}
      },
      backupUrl,
      siteFieldNames: new Set(
        (await this._projectWeb.fields.select('InternalName')<{ InternalName: string }[]>()).map(
          ({ InternalName }) => InternalName
        )
      )
    }
    // A stopped setup's backup gets the columns it lacks, and the values set since in the columns
    // that are still the list's own: written back over them, its own would undo those changes.
    const items = await this._readItemValues(
      context,
      replacements.map(({ name }) => name)
    )
    if (addToBackup(context.backup, replacements, items).length > 0) {
      try {
        await this._writeBackup(context)
      } catch (error) {
        warnOfReplacement(
          `Could not back up the columns [${listName}] has of its own, with their values, to the project site's assets, so the columns are left as they are: ${failureText(error)}`
        )
        return
      }
    }

    const resumed = Object.keys(context.backup.columns).filter(
      (name) => !replacements.some((replacement) => replacement.name === name)
    )
    let keepBackup =
      resumed.length > 0 && !(await this._resume(context, resumed, hubFields, hubSiteColumns))
    for (const replacement of keepBackup ? [] : replacements) {
      progressFunc?.(replacement.field.Title)
      const outcome = await this._replaceListColumn(context, replacement)
      if (outcome === 'replaced') replaced.push(replacement.name)
      if (outcome === 'failed') keepBackup = true
      if (outcome === 'restored' || outcome === 'failed') break
    }
    if (!keepBackup) await this._removeBackup(context)
  }

  /**
   * Writes back the values a setup that stopped midway backed up, into the fields that have none:
   * a value set since is kept, and a warning names it, since the backup, with the value it had,
   * goes to the recycle bin when every value is back. A field the setup removed from the list and
   * did not add again is added from the project site's site column.
   *
   * @param context The replacement
   * @param names Internal names of the backup's columns that are not to be replaced now
   * @param hubFields The fields of the hub's content type
   * @param hubSiteColumns The hub's site columns
   *
   * @returns Whether every value is back
   */
  private async _resume(
    context: IReplacementContext,
    names: string[],
    hubFields: IColumnField[],
    hubSiteColumns: SiteColumn[]
  ): Promise<boolean> {
    try {
      for (const name of names) {
        const field = hubFields.find(({ InternalName }) => InternalName === name) ?? {
          InternalName: name,
          SchemaXml: context.backup.columns[name].schemaXml
        }
        await this._addSiteColumns(context, getSiteColumnUnit(field, hubSiteColumns))
      }
      const kept: string[] = []
      const differ = await this._writeBack(context, names, true, kept)
      if (kept.length > 0) {
        warnOfReplacement(
          `${kept.join(', ')} in [${context.listName}] kept the value set since a setup stopped midway, not the one it backed up to [${context.backupUrl}], which goes to the project site's recycle bin when every value is back.`
        )
      }
      if (differ.length === 0) return true
      warnOfReplacement(
        `${differ.join(', ')} in [${context.listName}] did not get back the values that a setup which stopped midway backed up to [${context.backupUrl}], so the other columns of the list's own are left as they are.`
      )
    } catch (error) {
      warnOfReplacement(
        `Could not write back the values of [${context.listName}] that a setup which stopped midway backed up to [${context.backupUrl}], so the other columns of the list's own are left as they are: ${failureText(error)}`
      )
    }
    return false
  }

  /**
   * Replaces one column of the list's own by the project site's site column, with its values.
   *
   * @param context The replacement
   * @param replacement The column
   */
  private async _replaceListColumn(
    context: IReplacementContext,
    replacement: IListColumnReplacement
  ): Promise<ReplacementOutcome> {
    const { listName } = context
    const { name } = replacement
    const locked = [replacement.listField, replacement.listNote].find(
      (field) => field?.CanBeDeleted === false
    )
    if (locked) {
      warnOfReplacement(
        `SharePoint does not let [${locked.InternalName}] be removed from [${listName}], so [${name}] stays a column of the list's own, whose values search does not give the portfolio.`
      )
      return 'left'
    }
    try {
      // The site columns first: nothing is removed until they are there.
      if (replacement.note) await this._ensureSiteColumn(replacement.note, context.siteFieldNames)
      await this._ensureSiteColumn(
        { InternalName: name, SchemaXml: replacement.siteColumnSchema },
        context.siteFieldNames
      )
      await context.list.fields.getById(replacement.listField.Id).delete()
    } catch (error) {
      warnOfReplacement(
        `Could not replace [${name}] in [${listName}] by a site column of the project site, so it stays a column of the list's own, whose values search does not give the portfolio: ${failureText(error)}`
      )
      return 'left'
    }
    let differ: string[]
    try {
      await this._removeListNote(context, replacement)
      await this._addSiteColumns(context, replacement)
      differ = await this._writeBack(context, [name], false)
    } catch (error) {
      return await this._restoreListColumn(context, replacement, error)
    }
    if (differ.length > 0) {
      warnOfReplacement(
        `[${name}] in [${listName}] is a site column of the project site now, but ${differ.join(', ')} did not get back the value it had: the values are in [${context.backupUrl}]. The other columns of the list's own are left as they are.`
      )
      return 'failed'
    }
    Logger.write(
      `(ShieldedProjectService) (replaceListColumns) [${name}] in [${listName}] is a site column of the project site now, with its values.`,
      LogLevel.Info
    )
    return 'replaced'
  }

  /**
   * Removes the list's own hidden note column of a managed metadata column, which SharePoint
   * removes along with that column itself: only one still there is removed.
   *
   * @param context The replacement
   * @param replacement The managed metadata column
   */
  private async _removeListNote(
    context: IReplacementContext,
    { listNote }: IListColumnReplacement
  ): Promise<void> {
    if (!listNote || !isListColumn(listNote, context.listId)) return
    const fields = await context.list.fields.select('Id')<{ Id: string }[]>()
    if (fields.some(({ Id }) => normalizeId(Id) === normalizeId(listNote.Id))) {
      await context.list.fields.getById(listNote.Id).delete()
    }
  }

  /**
   * Adds the project site's site columns of a field to the list, the hidden note of a managed
   * metadata field first, each made from the hub's where the site lacks it. A column the list has
   * is left as it is.
   *
   * @param context The replacement
   * @param unit The field
   */
  private async _addSiteColumns(
    context: IReplacementContext,
    unit: ISiteColumnUnit
  ): Promise<void> {
    const inList = new Set(
      (await context.list.fields.select('InternalName')<{ InternalName: string }[]>()).map(
        ({ InternalName }) => InternalName
      )
    )
    const columns: SiteColumn[] = [
      ...(unit.note ? [unit.note] : []),
      { InternalName: unit.name, SchemaXml: unit.siteColumnSchema }
    ]
    for (const column of columns) {
      if (inList.has(column.InternalName)) continue
      await this._ensureSiteColumn(column, context.siteFieldNames)
      context.spList
        .get_fields()
        .add(context.jsomContext.web.get_fields().getByInternalNameOrTitle(column.InternalName))
      await executeQuery(context.jsomContext)
    }
  }

  /**
   * Gives a column its values back after it could not be replaced: made again as the list's own
   * from the backup's schema where the list has lost it, the managed metadata column's hidden
   * note first.
   *
   * @param context The replacement
   * @param replacement The column
   * @param error What the replacement failed with
   */
  private async _restoreListColumn(
    context: IReplacementContext,
    replacement: IListColumnReplacement,
    error: unknown
  ): Promise<ReplacementOutcome> {
    const { listName, backupUrl } = context
    const { name } = replacement
    const column = context.backup.columns[name]
    try {
      const inList = new Set(
        (await context.list.fields.select('InternalName')<{ InternalName: string }[]>()).map(
          ({ InternalName }) => InternalName
        )
      )
      for (const schemaXml of [column.noteSchemaXml, column.schemaXml].filter(Boolean)) {
        const internalName = getSchemaAttribute(schemaXml, 'Name')
        if (inList.has(internalName)) continue
        const created = context.spList
          .get_fields()
          .addFieldAsXml(
            transformFieldXml(schemaXml, { DisplayName: internalName }, LIST_FIELD_ATTRIBUTES),
            false,
            SP.AddFieldOptions.addFieldInternalNameHint
          )
        created.set_title(getSchemaAttribute(schemaXml, 'DisplayName') ?? internalName)
        created.update()
        await executeQuery(context.jsomContext)
      }
      const differ = await this._writeBack(context, [name], false)
      if (differ.length > 0) throw new Error(`${differ.join(', ')} did not get back its value`)
      warnOfReplacement(
        `Could not replace [${name}] in [${listName}] by a site column of the project site: ${failureText(error)}. [${name}] has its values again, and the other columns of the list's own are left as they are.`
      )
      return 'restored'
    } catch (restoreError) {
      warnOfReplacement(
        `Could not replace [${name}] in [${listName}] by a site column of the project site: ${failureText(error)}. Nor could it get its values back (${failureText(restoreError)}): they are in [${backupUrl}]. The other columns of the list's own are left as they are.`
      )
      return 'failed'
    }
  }

  /**
   * Writes the backed-up values of the columns back, without a new version, where they differ
   * from the backup, and reads them again.
   *
   * @param context The replacement
   * @param names Internal names of the columns
   * @param onlyIntoEmpty Whether only fields without a value get one: a setup that stopped
   * midway left the backup, and a value set since is kept
   * @param kept Given the fields that kept a value set since, as `[name] of item id`
   *
   * @returns The fields that do not have their backed-up values afterwards, as `[name] of item id`
   */
  private async _writeBack(
    context: IReplacementContext,
    names: string[],
    onlyIntoEmpty: boolean,
    kept?: string[]
  ): Promise<string[]> {
    const { backup, spList } = context
    const types = new Map(names.map((name) => [name, backup.columns[name].type]))
    const written: { id: string; name: string }[] = []
    for (const { id, values } of await this._readItemValues(context, names)) {
      const stored = backup.items[`${id}`]
      if (!stored) continue
      let item: SP.ListItem
      for (const [name, type] of types) {
        const value = stored[name]
        if (value == null) continue
        const current = toListColumnValue(values[name], type)
        if (getValueKey(current, type) === getValueKey(value, type)) continue
        if (onlyIntoEmpty && current !== undefined) {
          kept?.push(`[${name}] of item ${id}`)
          continue
        }
        item = item ?? spList.getItemById(id)
        this._setValue(context, item, name, type, value)
        written.push({ id: `${id}`, name })
      }
      if (item) updateWithoutVersion(item)
    }
    if (written.length === 0) return []
    await executeQuery(context.jsomContext)
    const after = new Map(
      (await this._readItemValues(context, names)).map(({ id, values }) => [`${id}`, values])
    )
    return written
      .filter(({ id, name }) => {
        const type = types.get(name)
        const value = toListColumnValue(after.get(id)?.[name], type)
        return getValueKey(value, type) !== getValueKey(backup.items[id][name], type)
      })
      .map(({ id, name }) => `[${name}] of item ${id}`)
  }

  /**
   * Gives an item a backed-up value, as JSOM takes it: a person by the ID the site has for the
   * person, a term by its ID, through the managed metadata field, which sets its hidden note too.
   *
   * @param context The replacement
   * @param item The list item
   * @param name Internal name of the field
   * @param type The field's type
   * @param value The value, as the backup keeps it
   */
  private _setValue(
    { jsomContext, spList }: IReplacementContext,
    item: SP.ListItem,
    name: string,
    type: string,
    value: ListColumnValue
  ): void {
    const toUser = ({ id }: IUserColumnValue) => {
      const user = new SP.FieldUserValue()
      user.set_lookupId(id)
      return user
    }
    switch (type) {
      case 'User':
        item.set_item(name, toUser(value as IUserColumnValue))
        return
      case 'UserMulti':
        item.set_item(name, (value as IUserColumnValue[]).map(toUser))
        return
      case 'URL': {
        const link = new SP.FieldUrlValue()
        link.set_url((value as IUrlColumnValue).url)
        link.set_description((value as IUrlColumnValue).description)
        item.set_item(name, link)
        return
      }
      case 'DateTime':
        item.set_item(name, new Date(value as string))
        return
      case 'TaxonomyFieldType':
      case 'TaxonomyFieldTypeMulti': {
        const field = jsomContext.clientContext.castTo(
          spList.get_fields().getByInternalNameOrTitle(name),
          SP.Taxonomy.TaxonomyField
        ) as SP.Taxonomy.TaxonomyField
        const terms = (Array.isArray(value) ? value : [value]) as ITermColumnValue[]
        if (type === 'TaxonomyFieldType') {
          const term = new SP.Taxonomy.TaxonomyFieldValue()
          term.set_label(terms[0].label)
          // A string, as `sp.taxonomy.js` takes it; the typings say `SP.Guid`.
          term.set_termGuid(terms[0].termGuid as unknown as SP.Guid)
          term.set_wssId(-1)
          field.setFieldValueByValue(item, term)
        } else {
          field.setFieldValueByValueCollection(
            item,
            new SP.Taxonomy.TaxonomyFieldValueCollection(
              jsomContext.clientContext,
              terms.map(({ label, termGuid }) => `-1;#${label}|${termGuid}`).join(';#'),
              field
            )
          )
        }
        return
      }
      default:
        item.set_item(name, value)
    }
  }

  /**
   * The values of the list's items in the columns, as JSOM reads them.
   *
   * @param context The replacement
   * @param names Internal names of the columns
   */
  private async _readItemValues(
    { jsomContext, spList }: IReplacementContext,
    names: string[]
  ): Promise<IItemValues[]> {
    if (names.length === 0) return []
    const items = spList.getItems(SP.CamlQuery.createAllItemsQuery())
    jsomContext.clientContext.load(items, `Include(Id,${names.join(',')})`)
    await executeQuery(jsomContext)
    const result: IItemValues[] = []
    const enumerator = items.getEnumerator()
    while (enumerator.moveNext()) {
      const item = enumerator.get_current()
      const values: Record<string, unknown> = {}
      for (const name of names) values[name] = item.get_item(name)
      result.push({ id: item.get_id(), values })
    }
    return result
  }

  /**
   * Where the backup of a list's columns is, server relative, in the project site's assets.
   *
   * @param listId The ID of the list
   */
  private _getBackupUrl(listId: string): string {
    const path = decodeURIComponent(new URL(this._projectUrl).pathname).replace(/\/$/, '')
    return `${path}/SiteAssets/${getListColumnBackupFileName(listId)}`
  }

  /**
   * The backup a setup that stopped midway left, if there is one.
   *
   * @param url Where the backup is, server relative
   */
  private async _readBackup(url: string): Promise<IListColumnBackup | undefined> {
    try {
      return JSON.parse(await this._projectWeb.getFileByServerRelativePath(url).getText())
    } catch (error) {
      if (error?.status === 404) return undefined
      throw error
    }
  }

  /**
   * Writes the backup to the project site's assets, made where the site has none.
   *
   * @param context The replacement, whose `backupUrl` is set to where the backup was written
   */
  private async _writeBackup(context: IReplacementContext): Promise<void> {
    const library = await this._projectWeb.lists.ensureSiteAssetsLibrary()
    const file = await library.rootFolder.files.addUsingPath(
      getListColumnBackupFileName(context.listId),
      JSON.stringify(context.backup),
      { Overwrite: true }
    )
    context.backupUrl = file?.ServerRelativeUrl ?? context.backupUrl
  }

  /**
   * Moves the backup to the project site's recycle bin, once every value is back. One left would
   * be written back from by a later setup, into the fields without a value.
   *
   * @param context The replacement
   */
  private async _removeBackup({ listName, backupUrl }: IReplacementContext): Promise<void> {
    try {
      await this._projectWeb.getFileByServerRelativePath(backupUrl).recycle()
    } catch (error) {
      if (error?.status === 404) return
      warnOfReplacement(
        `Could not remove [${backupUrl}], the backup of the columns [${listName}] had of its own: a later setup writes its values back into the fields of the list without a value. ${failureText(error)}`
      )
    }
  }
}
