import SPDataAdapter from '../../../../../data'
import type { IArchiveItemHistory } from '../../../../../data/SPDataAdapter/types'
import type { IArchiveItem } from '../../../../ArchiveDialog/ArchiveSelection/types'

/** The documents, lists and archive history the phase change's archive step offers. */
export interface IArchiveViewData {
  documents: IArchiveItem[]
  lists: IArchiveItem[]
  history: Map<string, IArchiveItemHistory>
}

/**
 * Reads what the phase change can archive: the project's documents, each disabled unless its type
 * is archiveable, its lists, each disabled when empty, and the archive history of each. Throws
 * when one of them cannot be read, so the step shows the error rather than nothing to archive.
 *
 * @param webUrl URL of the project, whose rows in the archive log give the history
 * @param refreshCache Read past the cache, as the step does each time it opens
 */
export async function fetchArchiveData(
  webUrl: string,
  refreshCache = false
): Promise<IArchiveViewData> {
  const [documents, lists, documentTypes, history] = await Promise.all([
    SPDataAdapter.getDocumentsForArchive(refreshCache),
    SPDataAdapter.getListsForArchive(refreshCache),
    SPDataAdapter.getTermFieldContext('GtDocumentType').then((field) =>
      SPDataAdapter.project.getDocumentTypes(field.termSetId, refreshCache)
    ),
    SPDataAdapter.getArchiveHistoryForItems(webUrl)
  ])
  const typeNames = new Map(documentTypes.map((type) => [type.id as string, type.name as string]))
  const archiveable = new Set(
    documentTypes.filter((type) => type.isArchiveable).map((type) => type.id as string)
  )
  return {
    documents: documents.map<IArchiveItem>((doc) => ({
      ...doc,
      documentTypeName: typeNames.get(doc.documentTypeId),
      selected: false,
      disabled: !archiveable.has(doc.documentTypeId)
    })),
    lists: lists.map<IArchiveItem>((list) => ({
      ...list,
      selected: false,
      disabled: list.itemCount === 0
    })),
    history
  }
}
