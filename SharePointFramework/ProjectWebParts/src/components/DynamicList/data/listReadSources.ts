import type { IWeb } from '@pnp/sp/webs'
import { IListReadSources } from 'pp365-shared-library'
import SPDataAdapter from '../../../data'

/**
 * Where the dynamic list reads its list from (the shared library's `fetchListData`): the web the
 * list is in, and the data adapter's portal data service and web, whose language and term store
 * name the terms.
 *
 * @param web The web the list is in, as the web part's context mode picks it
 */
export function getListReadSources(web: IWeb): IListReadSources {
  return {
    web,
    portalDataService: SPDataAdapter.portalDataService,
    termStoreWeb: SPDataAdapter.sp?.web
  }
}
