import type { IWeb } from '@pnp/sp/presets/all'
import { PermissionKind } from '@pnp/sp/security'
import resource from 'SharedResources'
import { EditableSPField } from '../models/EditableSPField'
import { ItemFieldValue, ItemFieldValues } from '../models/ItemFieldValues'
import type { SPField } from '../models/SPField'
import type { PortalDataService } from '../services/PortalDataService'
import { getItemFieldValues } from './getItemFieldValues'

/** Where a project's row in Prosjektdata is read from. */
export interface IProjectDataSources {
  /**
   * The hub's web.
   */
  web: IWeb

  /**
   * Reads the list's fields and the hub's project columns.
   */
  portalDataService: Pick<PortalDataService, 'getListFields' | 'getProjectColumns'>

  /**
   * The UI language (`nb-no`), for the names the hub's project columns give the fields.
   */
  locale?: string
}

/** A project's row in Prosjektdata, to show as the project information shows a project's. */
export interface IProjectDataProperties {
  /**
   * The row's id.
   */
  id: number

  /**
   * The fields of the row's content type with the row's values set, named and ordered by the
   * hub's project columns as the project information's are, and marked as required where the
   * content type requires them. The caller picks those to show; the shared form
   * (`CustomEditPanel`) shows those it may edit.
   */
  fields: EditableSPField[]

  /**
   * The row's values, with their texts and people.
   */
  fieldValues: ItemFieldValues

  /**
   * The list's id, which the form needs to save the values of some field types.
   */
  listId: string

  /**
   * Whether the user may edit the row.
   */
  canEdit: boolean
}

/**
 * Whether the user may edit an item, by the item's own permissions, which can differ from the
 * list's. A check that cannot be made counts as no.
 *
 * @param item The item, as `list.items.getById(id)` gives it
 */
async function canEditItem(item: {
  currentUserHasPermissions(kind: PermissionKind): Promise<boolean>
}): Promise<boolean> {
  try {
    return await item.currentUserHasPermissions(PermissionKind.EditListItems)
  } catch {
    return false
  }
}

/** A field as a content type has it. */
interface IFieldLink {
  Name: string
  Required?: boolean
  Hidden: boolean
}

/** A content type of the list, with the fields it has, and the hub's it is a copy of. */
interface IListContentType {
  StringId: string
  FieldLinks: IFieldLink[]
  Parent?: { FieldLinks?: IFieldLink[] }
}

/**
 * The fields of a row's content type, in the content type's order, without those it hides or the
 * hub's hides, and required where it requires them. The list's copy of the hub's content type
 * does not always follow it: on hubs from before 1.13.0 «Prosjekt» hides the budget fields, which
 * are the status report's, and the copy shows them. Prosjektdata holds one content type per kind of project
 * (Prosjekt, Prosjekt (Vei), Prosjekt (Forskning) …), and the list has the fields of them all.
 * A row whose content type the list does not name keeps the list's fields.
 *
 * @param fields The list's fields
 * @param contentTypes The list's content types
 * @param contentTypeId The row's content type
 */
function contentTypeFields(
  fields: SPField[],
  contentTypes: IListContentType[],
  contentTypeId: string | undefined
): EditableSPField[] {
  const contentType = contentTypes.find(
    ({ StringId }) => !!contentTypeId && StringId.toLowerCase() === contentTypeId.toLowerCase()
  )
  if (!contentType) return fields.map((field) => new EditableSPField(field))
  const hidden = [...contentType.FieldLinks, ...(contentType.Parent?.FieldLinks ?? [])]
    .filter((link) => link.Hidden)
    .map((link) => link.Name)
  return contentType.FieldLinks.filter((link) => !hidden.includes(link.Name)).flatMap((link) => {
    const field = fields.find(({ InternalName }) => InternalName === link.Name)
    if (!field) return []
    const editable = new EditableSPField(field)
    editable.required = link.Required
    return [editable]
  })
}

/**
 * A project's row in the hub's Prosjektdata, read as the project information reads a project's
 * properties: the fields of the row's content type beside the row's values with their texts and
 * people, so the same read view (`PropertyList`) and the same form (`CustomEditPanel`) show and
 * edit it. Also whether the user may edit the row.
 *
 * @param id The row's id
 * @param sources The hub's web, the portal data service and the UI language
 */
export async function readProjectDataProperties(
  id: number,
  sources: IProjectDataSources
): Promise<IProjectDataProperties> {
  const listName = resource.Lists_ProjectData_Title
  const list = sources.web.lists.getByTitle(listName)
  const item = list.items.getById(id)
  const [spFields, contentTypes, columns, listInfo, canEdit] = await Promise.all([
    sources.portalDataService.getListFields(listName, undefined, sources.web),
    list.contentTypes
      .select(
        'StringId',
        'FieldLinks/Name',
        'FieldLinks/Required',
        'FieldLinks/Hidden',
        'Parent/FieldLinks/Name',
        'Parent/FieldLinks/Hidden'
      )
      .expand('FieldLinks', 'Parent/FieldLinks')<IListContentType[]>(),
    sources.portalDataService.getProjectColumns(),
    list.select('Id')<{ Id: string }>(),
    canEditItem(item)
  ])
  // The project's own people fields, as the project information expands them: every person field
  // of the list would pass SharePoint's limit of lookups in one query on a list with many.
  const userFields = spFields
    .filter((field) => field.TypeAsString?.indexOf('User') === 0)
    .filter((field) => field.InternalName.indexOf('Gt') === 0)
    .map((field) => field.InternalName)
  const fieldValues = await getItemFieldValues(item, userFields, true)
  const { value: contentTypeId } = fieldValues.get<ItemFieldValue>('ContentTypeId', {
    format: 'object',
    defaultValue: {}
  })
  const fields = contentTypeFields(spFields, contentTypes, contentTypeId)
    .map((field) => field.init(columns, sources.locale).setValue(fieldValues))
    .sort((a, b) => {
      if (!a.column && !b.column) return 0
      if (!a.column) return 1
      if (!b.column) return -1
      return a.column.sortOrder - b.column.sortOrder
    })
  return { id, fields, fieldValues, listId: listInfo.Id, canEdit }
}
