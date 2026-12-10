import type { IWeb } from '@pnp/sp/presets/all'
import { PermissionKind } from '@pnp/sp/security'
import { getAllItems } from 'pp365-shared-library/lib/data/getAllItems'
import { fetchListData, IListData, IListReadSources } from 'pp365-shared-library/lib/data/listData'
import { IDEA_FIELDS } from '../components/IdeaModule/ideaFlow'
import {
  IdeaConfigurationModel,
  ILegacyIdeaList,
  SPIdeaConfigurationItem
} from '../models/IdeaConfigurationModel'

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
 * The idea list of a process on one list, through the shared list read: every row and every
 * field, in a fixed number of requests whatever the number of ideas. The columns are named by the
 * list's fields, as the list shows them, not by the hub's column configuration, and the module's
 * fields get theirs although the list's forms hide the recommendation and the decision.
 *
 * @param process The process
 * @param sources The hub's web, the portal data service and the web of the term store
 */
export function readIdeaList(
  process: IdeaConfigurationModel,
  sources: IListReadSources
): Promise<IListData> {
  return fetchListData(
    {
      listName: process.listTitle,
      useProjectContentColumnNames: false,
      alwaysShowFields: IDEA_FIELDS
    },
    sources
  )
}

/**
 * Whether the user can edit every idea in a process's list, which makes the user a processor
 * (D34): the right that overrides the list's «edit own only» (`CancelCheckout`, «Override list
 * behaviours»), which the processors' level and Full Control have. One request.
 *
 * @param web The hub's web
 * @param process The process
 */
export function canEditEveryIdea(web: IWeb, process: IdeaConfigurationModel): Promise<boolean> {
  return web.lists
    .getByTitle(process.listTitle)
    .currentUserHasPermissions(PermissionKind.CancelCheckout)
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
