import * as strings from 'ProjectWebPartsStrings'
import type {
  IArchiveItemHistory,
  IArchiveLogEntry,
  IArchiveOperation,
  IArchiveScopeStatus,
  IArchiveStatusInfo
} from './SPDataAdapter/types'

/**
 * The statuses the hub's archive log stores. They are the same whatever the page's language
 * (D4): the archive solution picks up `toArchive` and writes back the others, and the rows
 * written so far are Norwegian. The page shows each by its text (`archiveLogText`).
 */
export const ARCHIVE_LOG_STATUS = {
  toArchive: 'Til arkiv',
  archived: 'Arkivert',
  error: 'Feil',
  warning: 'Advarsel'
} as const

/** The scopes the archive log stores, as `ARCHIVE_LOG_STATUS`. */
export const ARCHIVE_LOG_SCOPE = {
  document: 'Dokument',
  list: 'Liste'
} as const

/** The operations the archive log stores, as `ARCHIVE_LOG_STATUS`. */
export const ARCHIVE_LOG_OPERATION = {
  phaseTransition: 'Faseovergang',
  manual: 'Manuell arkivering'
} as const

/** The English values 1.12 to 1.15 wrote on English pages, by the stored value each stands for. */
const ENGLISH_VALUES: Record<string, string> = {
  'To archive': ARCHIVE_LOG_STATUS.toArchive,
  Archived: ARCHIVE_LOG_STATUS.archived,
  Error: ARCHIVE_LOG_STATUS.error,
  Warning: ARCHIVE_LOG_STATUS.warning,
  Document: ARCHIVE_LOG_SCOPE.document,
  List: ARCHIVE_LOG_SCOPE.list,
  'Phase Transition': ARCHIVE_LOG_OPERATION.phaseTransition,
  'Manual archive': ARCHIVE_LOG_OPERATION.manual
}

/**
 * A stored status, scope or operation as its fixed value, whichever language wrote it. A value the
 * archive solution wrote that is neither stays as it is.
 */
export function normalizeArchiveLogValue(value: string | undefined): string {
  const trimmed = (value ?? '').trim()
  return ENGLISH_VALUES[trimmed] ?? trimmed
}

/** The page's text for a stored status, scope or operation; one it does not know shows as stored. */
export function archiveLogText(value: string | undefined): string {
  const texts: Record<string, string> = {
    [ARCHIVE_LOG_STATUS.toArchive]: strings.ArchiveLogStatusInProgress,
    [ARCHIVE_LOG_STATUS.archived]: strings.ArchiveLogStatusSuccess,
    [ARCHIVE_LOG_STATUS.error]: strings.ArchiveLogStatusError,
    [ARCHIVE_LOG_STATUS.warning]: strings.ArchiveLogStatusWarning,
    [ARCHIVE_LOG_SCOPE.document]: strings.ArchiveLogScopeDocument,
    [ARCHIVE_LOG_SCOPE.list]: strings.ArchiveLogScopeList,
    [ARCHIVE_LOG_OPERATION.phaseTransition]: strings.ArchiveLogOperationPhaseTransition,
    [ARCHIVE_LOG_OPERATION.manual]: strings.ArchiveLogOperationManual
  }
  const stored = normalizeArchiveLogValue(value)
  return texts[stored] ?? stored
}

/** One entry the project writes to the archive log. */
export interface IArchiveLogWrite {
  /** Title of the document or list */
  title: string
  /** A value of `ARCHIVE_LOG_STATUS` */
  status: string
  /** A value of `ARCHIVE_LOG_OPERATION` */
  operation: string
  /** A value of `ARCHIVE_LOG_SCOPE` */
  scope: string
  /** URL of the project */
  webUrl: string
  message?: string
  /** URL of the document or list */
  reference?: string
  /** Stable GUID of the item (a document's UniqueId, a list's Id), so its history outlives a rename */
  itemId?: string
  /** Shared by the entries of one archive run */
  batchId?: string
  /** The phase a phase change leaves */
  fromPhase?: string
  /** The phase a phase change enters */
  toPhase?: string
}

/**
 * The log item for an entry. The case, the journal post, the case responsible's email and the
 * archived URL are left to the archive solution, which fills them on the item.
 */
export function archiveLogItem(entry: IArchiveLogWrite): IArchiveLogEntry {
  return {
    Title: entry.title,
    GtLogStatus: entry.status,
    GtLogOperation: entry.operation,
    GtLogMessage: entry.message ?? '',
    GtLogScope: entry.scope,
    GtLogWebUrl: entry.webUrl,
    GtLogReference: entry.reference ?? '',
    GtLogItemId: entry.itemId ?? '',
    GtLogBatchId: entry.batchId ?? '',
    GtLogFromPhase: entry.fromPhase ?? '',
    GtLogToPhase: entry.toPhase ?? ''
  }
}

/** A row of a project's archive log, as the status and the history read it. */
export interface IArchiveLogRow {
  Title?: string
  Created: string
  GtLogOperation?: string
  GtLogMessage?: string
  GtLogScope?: string
  GtLogStatus?: string
  GtLogReference?: string
  GtLogItemId?: string
}

/**
 * A project's archive log summed up by operation and calendar day, newest first, each with its
 * documents and lists counted by status. Rows written on English pages count as the fixed values
 * they stand for (D4).
 *
 * @param rows The project's rows, newest first
 * @returns The summary, or `null` when there are no rows
 */
export function summarizeArchiveLog(rows: IArchiveLogRow[]): IArchiveStatusInfo | null {
  const groups = new Map<string, IArchiveLogRow[]>()
  for (const row of rows) {
    const key = `${normalizeArchiveLogValue(row.GtLogOperation) || 'Unknown'}|${new Date(
      row.Created
    ).toDateString()}`
    groups.set(key, [...(groups.get(key) ?? []), row])
  }
  const operations: IArchiveOperation[] = Array.from(groups.entries()).map(([key, group]) => {
    const scopes = new Map<string, IArchiveScopeStatus>()
    let documentCount = 0
    let listCount = 0
    for (const row of group) {
      const scope = normalizeArchiveLogValue(row.GtLogScope) || 'N/A'
      const status = normalizeArchiveLogValue(row.GtLogStatus) || 'N/A'
      if (scope === ARCHIVE_LOG_SCOPE.document) documentCount++
      else if (scope === ARCHIVE_LOG_SCOPE.list) listCount++
      const counted = scopes.get(`${scope}|${status}`)
      if (counted) counted.count++
      else scopes.set(`${scope}|${status}`, { scope, status, count: 1 })
    }
    return {
      operation: key.split('|')[0],
      date: new Date(group[0].Created),
      message: group[0].GtLogMessage || '',
      documentCount,
      listCount,
      totalItems: group.length,
      scopes: Array.from(scopes.values())
    }
  })
  if (operations.length === 0) return null
  operations.sort((a, b) => b.date.getTime() - a.date.getTime())
  return { lastArchiveDate: operations[0].date, operations }
}

/**
 * The newest archive log entry of each item the project has archived, under the item's stable id,
 * its URL and its title, so the selector finds it after a rename. A key goes to the newest row
 * that has it.
 *
 * @param rows The project's rows, newest first
 */
export function archiveHistoryByKey(rows: IArchiveLogRow[]): Map<string, IArchiveItemHistory> {
  const history = new Map<string, IArchiveItemHistory>()
  for (const row of rows) {
    const entry: IArchiveItemHistory = {
      date: new Date(row.Created),
      status: normalizeArchiveLogValue(row.GtLogStatus),
      operation: normalizeArchiveLogValue(row.GtLogOperation),
      titleAtTimeOfArchive: row.Title || ''
    }
    for (const key of [row.GtLogItemId, row.GtLogReference, row.Title]) {
      if (key && !history.has(key)) history.set(key, entry)
    }
  }
  return history
}
