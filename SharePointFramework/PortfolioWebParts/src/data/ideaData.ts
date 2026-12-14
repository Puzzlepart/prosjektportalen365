import type { IWeb } from '@pnp/sp/presets/all'
import { PermissionKind } from '@pnp/sp/security'
import { getAllItems } from 'pp365-shared-library/lib/data/getAllItems'
import {
  fetchListData,
  fetchSingleItem,
  IListData,
  IListReadOptions,
  IListReadSources
} from 'pp365-shared-library/lib/data/listData'
import { EditableSPField } from 'pp365-shared-library/lib/models/EditableSPField'
import { IListColumn } from 'pp365-shared-library/lib/types'
import resource from 'SharedResources'
import { IDEA_FIELDS } from '../components/IdeaModule/ideaFlow'
import {
  IdeaConfigurationModel,
  ILegacyIdeaList,
  SPIdeaConfigurationItem
} from '../models/IdeaConfigurationModel'

/** The content type «Idé», by its id, which a list's copy of it starts with. */
const IDEA_CONTENT_TYPE_ID = '0x010051B3FDFBBF5B45AFA27CB969EF363140'

/** SharePoint's own fields, which every list has. */
const SYSTEM_FIELDS = ['Created', 'Modified', 'Author', 'Editor']

/** Full Control's role type: it edits every idea, without being the processors' level. */
const FULL_CONTROL = 5

/**
 * The right that overrides «edit own only» (`CancelCheckout`, the ninth right, D34), in the low
 * half of a permission mask.
 */
const CANCEL_CHECKOUT_BIT = 0x100

/**
 * Every idea process on the hub: one per row in Idékonfigurasjon, in the order the rows were
 * made. The rows are read in full, so none is left out.
 *
 * @param web The hub's web
 * @param listName The configuration list's title
 */
export async function readIdeaProcesses(
  web: IWeb,
  listName: string
): Promise<IdeaConfigurationModel[]> {
  const items = await getAllItems<SPIdeaConfigurationItem>(
    web.lists
      .getByTitle(listName)
      .items.select(...new SPIdeaConfigurationItem().fields)
      .orderBy('Id')
  )
  return items.map((item) => new IdeaConfigurationModel(item))
}

/**
 * How the module reads an idea list: its columns named by the list's fields, as the list shows
 * them, not by the hub's column configuration, and the module's fields among them although the
 * list's forms hide the recommendation and the decision.
 *
 * @param process The process
 */
function ideaListOptions(process: IdeaConfigurationModel): IListReadOptions {
  return {
    listName: process.listTitle,
    useProjectContentColumnNames: false,
    alwaysShowFields: IDEA_FIELDS
  }
}

/**
 * The fields the list's content types require. The list's own fields say only the title is,
 * while «Idé» requires five fields of the registration too, as SharePoint's own form does. A list
 * whose content types cannot be read keeps what its fields say.
 *
 * @param web The hub's web
 * @param listTitle The list's title
 */
async function readRequiredFields(web: IWeb, listTitle: string): Promise<Set<string>> {
  try {
    const contentTypes: any[] = await web.lists
      .getByTitle(listTitle)
      .contentTypes.select('FieldLinks/Name', 'FieldLinks/Required')
      .expand('FieldLinks')()
    return new Set(
      contentTypes.flatMap((contentType) =>
        (contentType.FieldLinks ?? [])
          .filter((link: any) => link.Required)
          .map((link: any) => link.Name)
      )
    )
  } catch {
    return new Set()
  }
}

/**
 * The idea list of a process on one list, through the shared list read: every row and every
 * field, in a fixed number of requests whatever the number of ideas, with the fields its content
 * type requires marked as required for the module's form.
 *
 * @param process The process
 * @param sources The hub's web, the portal data service and the web of the term store
 */
export async function readIdeaList(
  process: IdeaConfigurationModel,
  sources: IListReadSources
): Promise<IListData> {
  const [list, required] = await Promise.all([
    fetchListData(ideaListOptions(process), sources),
    readRequiredFields(sources.web, process.listTitle)
  ])
  for (const field of list.fields ?? []) {
    if (required.has(field.internalName)) field.required = true
  }
  return list
}

/**
 * One idea, read again as the list read gives its rows, after the module has saved it.
 *
 * @param process The process
 * @param id The idea's id
 * @param columns The list's columns, as the list read gave them
 * @param sources The hub's web, the portal data service and the web of the term store
 */
export function readIdea(
  process: IdeaConfigurationModel,
  id: number,
  columns: IListColumn[],
  sources: IListReadSources
): Promise<Record<string, any>> {
  return fetchSingleItem(ideaListOptions(process), sources, id, columns)
}

/** An idea's row in Prosjektdata, as the module's form edits it (D39). */
export interface IProjectDataForm {
  /**
   * The list's fields, those its content types require marked; the form shows those it may edit.
   */
  fields: EditableSPField[]
  /**
   * The row, as the list read gives it.
   */
  item: Record<string, any>
  /**
   * The list's id, which the form needs to save the values of some field types.
   */
  listId: string
}

/**
 * An idea's row in Prosjektdata for the module's form (D39): the list's fields, the row and the
 * list's id, read together.
 *
 * @param id The row's id
 * @param sources The hub's web, the portal data service and the web of the term store
 */
export async function readProjectDataForm(
  id: number,
  sources: IListReadSources
): Promise<IProjectDataForm> {
  const listName = resource.Lists_ProjectData_Title
  const [fields, required, item, list] = await Promise.all([
    sources.portalDataService.getListFields(listName, undefined, sources.web),
    readRequiredFields(sources.web, listName),
    fetchSingleItem({ listName, useProjectContentColumnNames: false }, sources, id),
    sources.web.lists.getByTitle(listName).select('Id')<{ Id: string }>()
  ])
  return {
    fields: fields.map((field) => {
      const editable = new EditableSPField(field)
      if (required.has(editable.internalName)) editable.required = true
      return editable
    }),
    item,
    listId: list.Id
  }
}

/** What the user may do in a process's list. */
export interface IIdeaPermissions {
  /**
   * May add ideas: the start page's «Registrer ny idé».
   */
  canAdd: boolean

  /**
   * May edit every idea, which makes the user a processor (D34).
   */
  isProcessor: boolean
}

/**
 * What the user may do in a process's list, from the user's rights on it in one request: add
 * ideas, and edit every idea, which makes the user a processor (D34). The right that overrides the
 * list's «edit own only» is `CancelCheckout` («Override list behaviours»), which the processors'
 * level and Full Control have.
 *
 * @param web The hub's web
 * @param process The process
 */
export async function readIdeaPermissions(
  web: IWeb,
  process: IdeaConfigurationModel
): Promise<IIdeaPermissions> {
  const list = web.lists.getByTitle(process.listTitle)
  const permissions = await list.getCurrentUserEffectivePermissions()
  return {
    canAdd: list.hasPermissions(permissions, PermissionKind.AddListItems),
    isProcessor: list.hasPermissions(permissions, PermissionKind.CancelCheckout)
  }
}

/**
 * The old lists of a pair not moved yet, with the address of each one's default view, for the
 * module's links to them. A list that cannot be read is left out.
 *
 * @param web The hub's web
 * @param process The process
 */
export async function readLegacyIdeaLists(
  web: IWeb,
  process: IdeaConfigurationModel
): Promise<ILegacyIdeaList[]> {
  const titles = [process.registrationList, process.processingList].filter(Boolean)
  const lists = await Promise.all(
    titles.map(async (title) => {
      try {
        const list = await web.lists.getByTitle(title).select('Title', 'DefaultViewUrl')()
        return { title: list.Title, url: list.DefaultViewUrl }
      } catch {
        return null
      }
    })
  )
  return lists.filter(Boolean)
}

/**
 * Saves a process's settings to its row in Idékonfigurasjon (D43).
 *
 * @param web The hub's web
 * @param listName Idékonfigurasjon's title
 * @param id The process's row
 * @param item The row's fields
 */
export async function saveIdeaProcess(
  web: IWeb,
  listName: string,
  id: number,
  item: Partial<SPIdeaConfigurationItem>
): Promise<void> {
  await web.lists.getByTitle(listName).items.getById(id).update(item)
}

/**
 * Adds a process to Idékonfigurasjon (D43), and gives its row's id.
 *
 * @param web The hub's web
 * @param listName Idékonfigurasjon's title
 * @param item The row's fields
 */
export async function addIdeaProcess(
  web: IWeb,
  listName: string,
  item: Partial<SPIdeaConfigurationItem>
): Promise<number> {
  const added: Record<string, any> = await web.lists.getByTitle(listName).items.add(item)
  return added?.Id ?? added?.ID
}

/** What the settings check of a process's list (D42); a part that could not be read is unknown. */
export interface IIdeaListCheck {
  /**
   * The list could be read.
   */
  exists: boolean
  /**
   * The list has the content type «Idé».
   */
  hasContentType?: boolean
  /**
   * The fields the module reads that the list lacks.
   */
  missingFields?: string[]
  /**
   * The users can edit their own ideas only («edit own only»).
   */
  editsOwnOnly?: boolean
  /**
   * The list has permissions of its own, and a level besides Full Control that edits every
   * idea: the processors' (D18, D30).
   */
  hasProcessorsLevel?: boolean
}

/**
 * Reads, or gives nothing when the read fails.
 *
 * @param read The read
 */
async function readOrUnknown<T>(read: () => Promise<T>): Promise<T | undefined> {
  try {
    return await read()
  } catch {
    return undefined
  }
}

/**
 * Checks a process's list as a list made by hand must be (D6, D42): it can be read, it has the
 * content type «Idé» and the fields the module reads, users edit only their own ideas, and it has
 * permissions of its own with the processors' level. The level is found by the right it gives,
 * which overrides «edit own only», not by its name, which follows the hub's language.
 *
 * @param web The hub's web
 * @param listTitle The list's title
 */
export async function checkIdeaList(web: IWeb, listTitle: string): Promise<IIdeaListCheck> {
  const list = web.lists.getByTitle(listTitle)
  const info = await readOrUnknown(() =>
    list.select('WriteSecurity', 'HasUniqueRoleAssignments')<{
      WriteSecurity: number
      HasUniqueRoleAssignments: boolean
    }>()
  )
  if (!info) return { exists: false }
  const [contentTypes, fields, assignments] = await Promise.all([
    readOrUnknown(() => list.contentTypes.select('StringId')<{ StringId: string }[]>()),
    readOrUnknown(() => list.fields.select('InternalName')<{ InternalName: string }[]>()),
    readOrUnknown(() =>
      list.roleAssignments
        .select('RoleDefinitionBindings/BasePermissions', 'RoleDefinitionBindings/RoleTypeKind')
        .expand('RoleDefinitionBindings')<Record<string, any>[]>()
    )
  ])
  const fieldNames = new Set((fields ?? []).map((field) => field.InternalName))
  const isProcessorsLevel = (definition: Record<string, any>) =>
    definition.RoleTypeKind !== FULL_CONTROL &&
    (Number(definition.BasePermissions?.Low ?? 0) & CANCEL_CHECKOUT_BIT) !== 0
  return {
    exists: true,
    hasContentType: contentTypes?.some((contentType) =>
      (contentType.StringId ?? '').toUpperCase().startsWith(IDEA_CONTENT_TYPE_ID.toUpperCase())
    ),
    missingFields: fields
      ? IDEA_FIELDS.filter((name) => !SYSTEM_FIELDS.includes(name) && !fieldNames.has(name))
      : undefined,
    editsOwnOnly: info.WriteSecurity === 2,
    hasProcessorsLevel: assignments
      ? info.HasUniqueRoleAssignments &&
        assignments.some((assignment) =>
          (assignment.RoleDefinitionBindings ?? []).some(isProcessorsLevel)
        )
      : undefined
  }
}
