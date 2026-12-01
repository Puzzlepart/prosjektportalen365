import strings from 'ProjectWebPartsStrings'
import {
  ARCHIVE_LOG_OPERATION,
  ARCHIVE_LOG_SCOPE,
  ARCHIVE_LOG_STATUS,
  archiveHistoryByKey,
  archiveLogItem,
  archiveLogText,
  IArchiveLogRow,
  normalizeArchiveLogValue,
  summarizeArchiveLog
} from './archiveLog'

/** A log row; the times are midday UTC, so the rows of one day stay one day in any zone CI uses. */
const row = (
  Created: string,
  GtLogOperation: string,
  GtLogScope: string,
  GtLogStatus: string
): IArchiveLogRow => ({ Created, GtLogOperation, GtLogScope, GtLogStatus, GtLogMessage: '' })

/**
 * The archive log stores fixed values whatever the page's language (D4), and reads the English
 * values 1.12 to 1.15 wrote on English pages as the values they stand for.
 */
describe('normalizeArchiveLogValue', () => {
  it('reads the English values as the stored values they stand for', () => {
    expect(
      [
        'To archive',
        'Archived',
        'Error',
        'Warning',
        'Document',
        'List',
        'Phase Transition',
        'Manual archive'
      ].map(normalizeArchiveLogValue)
    ).toEqual([
      'Til arkiv',
      'Arkivert',
      'Feil',
      'Advarsel',
      'Dokument',
      'Liste',
      'Faseovergang',
      'Manuell arkivering'
    ])
  })

  it('keeps a stored value, and one the archive solution wrote, as it is', () => {
    expect(normalizeArchiveLogValue(ARCHIVE_LOG_STATUS.toArchive)).toBe('Til arkiv')
    expect(normalizeArchiveLogValue(' Journalført ')).toBe('Journalført')
    expect(normalizeArchiveLogValue(undefined)).toBe('')
  })
})

describe('archiveLogText', () => {
  it("shows a stored value, in either language, by the page's text", () => {
    expect(archiveLogText(ARCHIVE_LOG_STATUS.toArchive)).toBe(strings.ArchiveLogStatusInProgress)
    expect(archiveLogText('Archived')).toBe(strings.ArchiveLogStatusSuccess)
    expect(archiveLogText(ARCHIVE_LOG_SCOPE.list)).toBe(strings.ArchiveLogScopeList)
    expect(archiveLogText('Phase Transition')).toBe(strings.ArchiveLogOperationPhaseTransition)
    expect(archiveLogText('Journalført')).toBe('Journalført')
  })
})

/**
 * The project fills the fields it knows (F4); the case, the journal post, the case responsible's
 * email and the archived URL are the archive solution's, which fills them on the item later.
 */
describe('archiveLogItem', () => {
  it("fills the project's fields and leaves the archive solution's to it", () => {
    expect(
      archiveLogItem({
        title: 'Sluttrapport.docx',
        status: ARCHIVE_LOG_STATUS.toArchive,
        operation: ARCHIVE_LOG_OPERATION.phaseTransition,
        scope: ARCHIVE_LOG_SCOPE.document,
        webUrl: 'https://contoso.sharepoint.com/sites/p',
        message: 'Faseovergang fra Gjennomføre til Avslutte',
        reference: '/sites/p/Delte dokumenter/Sluttrapport.docx',
        itemId: 'guid-1',
        batchId: 'batch-1',
        fromPhase: 'Gjennomføre',
        toPhase: 'Avslutte'
      })
    ).toEqual({
      Title: 'Sluttrapport.docx',
      GtLogStatus: 'Til arkiv',
      GtLogOperation: 'Faseovergang',
      GtLogMessage: 'Faseovergang fra Gjennomføre til Avslutte',
      GtLogScope: 'Dokument',
      GtLogWebUrl: 'https://contoso.sharepoint.com/sites/p',
      GtLogReference: '/sites/p/Delte dokumenter/Sluttrapport.docx',
      GtLogItemId: 'guid-1',
      GtLogBatchId: 'batch-1',
      GtLogFromPhase: 'Gjennomføre',
      GtLogToPhase: 'Avslutte'
    })
  })

  it('writes the phases empty for a manual archive', () => {
    const item = archiveLogItem({
      title: 'Risikoer',
      status: ARCHIVE_LOG_STATUS.toArchive,
      operation: ARCHIVE_LOG_OPERATION.manual,
      scope: ARCHIVE_LOG_SCOPE.list,
      webUrl: '/sites/p',
      batchId: 'batch-2'
    })
    expect([item.GtLogBatchId, item.GtLogFromPhase, item.GtLogToPhase]).toEqual(['batch-2', '', ''])
  })
})

describe('summarizeArchiveLog', () => {
  it('counts the rows written on English pages with the Norwegian ones', () => {
    const summary = summarizeArchiveLog([
      row('2026-11-20T12:00:00Z', 'Faseovergang', 'Dokument', 'Til arkiv'),
      row('2026-11-20T11:00:00Z', 'Phase Transition', 'Document', 'Archived'),
      row('2026-11-20T10:00:00Z', 'Phase Transition', 'List', 'Error'),
      row('2026-11-18T12:00:00Z', 'Manuell arkivering', 'Dokument', 'Arkivert')
    ])
    expect(
      summary.operations.map(({ operation, documentCount, listCount, totalItems }) => [
        operation,
        documentCount,
        listCount,
        totalItems
      ])
    ).toEqual([
      ['Faseovergang', 2, 1, 3],
      ['Manuell arkivering', 1, 0, 1]
    ])
    expect(summary.operations[0].scopes).toEqual([
      { scope: 'Dokument', status: 'Til arkiv', count: 1 },
      { scope: 'Dokument', status: 'Arkivert', count: 1 },
      { scope: 'Liste', status: 'Feil', count: 1 }
    ])
    expect(summary.lastArchiveDate).toEqual(new Date('2026-11-20T12:00:00Z'))
  })

  it('gives nothing for a project without rows', () => {
    expect(summarizeArchiveLog([])).toBeNull()
  })
})

describe('archiveHistoryByKey', () => {
  it("finds an item's newest entry by its id, its URL and its title after a rename", () => {
    const history = archiveHistoryByKey([
      {
        Created: '2026-11-20T12:00:00Z',
        Title: 'Sluttrapport v2.docx',
        GtLogItemId: 'guid-1',
        GtLogReference: '/sites/p/Delte dokumenter/Sluttrapport v2.docx',
        GtLogStatus: 'Archived',
        GtLogOperation: 'Manual archive'
      },
      {
        Created: '2026-11-18T12:00:00Z',
        Title: 'Sluttrapport.docx',
        GtLogItemId: 'guid-1',
        GtLogReference: '/sites/p/Delte dokumenter/Sluttrapport.docx',
        GtLogStatus: 'Til arkiv',
        GtLogOperation: 'Faseovergang'
      }
    ])
    expect(history.get('guid-1')).toEqual({
      date: new Date('2026-11-20T12:00:00Z'),
      status: 'Arkivert',
      operation: 'Manuell arkivering',
      titleAtTimeOfArchive: 'Sluttrapport v2.docx'
    })
    expect(history.get('/sites/p/Delte dokumenter/Sluttrapport.docx').status).toBe('Til arkiv')
    expect(history.get('Sluttrapport.docx').titleAtTimeOfArchive).toBe('Sluttrapport.docx')
  })
})
