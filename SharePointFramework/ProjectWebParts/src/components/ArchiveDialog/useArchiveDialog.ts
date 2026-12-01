import { useState } from 'react'
import { useId } from '@fluentui/react-components'
import { getGUID } from '@pnp/core'
import * as strings from 'ProjectWebPartsStrings'
import SPDataAdapter from '../../data'
import { ARCHIVE_LOG_OPERATION, ARCHIVE_LOG_SCOPE, ARCHIVE_LOG_STATUS } from '../../data/archiveLog'
import { useArchiveDialogData } from './useArchiveDialogData'
import { IArchiveConfiguration, IArchiveItem } from './ArchiveSelection/types'
import { ArchiveDialogView, IArchiveDialogProps, IArchiveProgressState } from './types'

/**
 * Writes an archive-log entry for every selected document and list, reporting progress per scope
 * through `onProgress`. The hub answers an entry it does not take with its error rather than
 * throwing, and either way the item is counted as failed and the run goes on. The entries of one
 * run share a batch id.
 *
 * @returns The final progress (`error` when anything failed) and the items that failed
 */
async function writeArchiveLogEntries(
  config: IArchiveConfiguration,
  webUrl: string,
  onProgress: (next: IArchiveProgressState) => void
): Promise<{ progress: IArchiveProgressState; failed: IArchiveConfiguration }> {
  const batchId = getGUID()
  const docs = config.documents || []
  const lists = config.lists || []
  const failed: IArchiveConfiguration = { documents: [], lists: [] }
  const state: IArchiveProgressState = {
    documents: { current: 0, total: docs.length, failed: 0 },
    lists: { current: 0, total: lists.length, failed: 0 },
    status: 'running'
  }
  const emit = () =>
    onProgress({
      documents: { ...state.documents },
      lists: { ...state.lists },
      status: state.status
    })
  const isWritten = async (item: IArchiveItem, scope: string) => {
    try {
      const error = await SPDataAdapter.writeToArchiveLog({
        title: item.title,
        status: ARCHIVE_LOG_STATUS.toArchive,
        operation: ARCHIVE_LOG_OPERATION.manual,
        scope,
        webUrl,
        message: strings.ArchiveManualMessage,
        reference: item.url || '',
        itemId: item.spItemId,
        batchId
      })
      return !error
    } catch {
      return false
    }
  }
  emit()
  for (const doc of docs) {
    if (!(await isWritten(doc, ARCHIVE_LOG_SCOPE.document))) {
      state.documents.failed++
      failed.documents.push(doc)
    }
    state.documents.current++
    emit()
  }
  for (const list of lists) {
    if (!(await isWritten(list, ARCHIVE_LOG_SCOPE.list))) {
      state.lists.failed++
      failed.lists.push(list)
    }
    state.lists.current++
    emit()
  }
  state.status = state.documents.failed + state.lists.failed > 0 ? 'error' : 'success'
  emit()
  return { progress: state, failed }
}

/**
 * Component logic for `ArchiveDialog`: loads archivable documents and lists,
 * tracks the wizard view + current selection, runs the archive operation with
 * progress, and gates closing behind a confirmation when there are unsaved
 * selections.
 */
export function useArchiveDialog({ open, webUrl, onDismiss, onArchived }: IArchiveDialogProps) {
  const fluentProviderId = useId('fp-archive-dialog')
  const { documents, lists, history, hasDocumentTypes, isLoading, error, refresh } =
    useArchiveDialogData(webUrl, open)
  const [view, setView] = useState<ArchiveDialogView>('selection')
  const [config, setConfig] = useState<IArchiveConfiguration>({ documents: [], lists: [] })
  const emptyProgress: IArchiveProgressState = {
    documents: { current: 0, total: 0, failed: 0 },
    lists: { current: 0, total: 0, failed: 0 },
    status: 'running'
  }
  const [progress, setProgress] = useState<IArchiveProgressState>(emptyProgress)
  // What the last run did not write, which «Prøv igjen» writes again.
  const [failed, setFailed] = useState<IArchiveConfiguration | null>(null)
  const [showCloseConfirm, setShowCloseConfirm] = useState(false)

  const selectedCount = (config.documents?.length || 0) + (config.lists?.length || 0)
  const needsCloseConfirm = selectedCount > 0 && (view === 'selection' || view === 'confirm')

  const resetAndClose = () => {
    setView('selection')
    setConfig({ documents: [], lists: [] })
    setProgress(emptyProgress)
    setFailed(null)
    setShowCloseConfirm(false)
    onDismiss()
  }

  const requestClose = () => {
    if (needsCloseConfirm) {
      setShowCloseConfirm(true)
      return
    }
    resetAndClose()
  }

  /** Runs the archive for the selection, or, after a run that failed, for what it did not write. */
  const handleConfirm = async () => {
    const pending = view === 'completed' && failed ? failed : config
    setView('archiving')
    try {
      const result = await writeArchiveLogEntries(pending, webUrl, setProgress)
      setFailed(result.progress.status === 'error' ? result.failed : null)
      // Refresh status regardless — a partial run still wrote some rows.
      onArchived?.()
    } catch {
      setProgress((prev) => ({ ...prev, status: 'error' }))
    } finally {
      setView('completed')
    }
  }

  const title =
    view === 'archiving'
      ? strings.ArchiveProgressTitle
      : view === 'completed'
        ? strings.ArchiveCompletedTitle
        : strings.ArchiveViewTitle

  return {
    fluentProviderId,
    documents,
    lists,
    history,
    hasDocumentTypes,
    isLoading,
    error,
    refresh,
    view,
    setView,
    config,
    setConfig,
    progress,
    showCloseConfirm,
    setShowCloseConfirm,
    selectedCount,
    resetAndClose,
    requestClose,
    handleConfirm,
    title
  }
}
