import { useContext, useEffect, useState } from 'react'
import {
  IArchiveConfiguration,
  IArchiveItem
} from '../../../../ArchiveDialog/ArchiveSelection/types'
import { ProjectPhasesContext } from '../../../context'
import { ChangePhaseDialogContext } from '../../context'
import { SET_ARCHIVE_CONFIGURATION } from '../../reducer'
import { fetchArchiveData, IArchiveViewData } from './fetchArchiveData'

// One empty list for every render while the step loads: the selection reports its configuration
// whenever its items change, and a new array per render made that a loop.
const NO_ITEMS: IArchiveItem[] = []

/**
 * Component logic for `ArchiveView`. Reads the documents and lists past the cache each time the
 * view opens, since the web part may have loaded long before the phase change, and again on «Prøv
 * igjen» after a read that failed.
 */
export function useArchiveView() {
  const context = useContext(ProjectPhasesContext)
  const dialogContext = useContext(ChangePhaseDialogContext)
  const webUrl = context.props.webAbsoluteUrl
  const [data, setData] = useState<IArchiveViewData | null>(null)
  const [error, setError] = useState<Error | undefined>(undefined)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setData(null)
    setError(undefined)
    fetchArchiveData(webUrl, true)
      .then((fetched) => {
        if (!cancelled) setData(fetched)
      })
      .catch((reason) => {
        if (!cancelled) setError(reason instanceof Error ? reason : new Error(String(reason)))
      })
    return () => {
      cancelled = true
    }
  }, [webUrl, attempt])

  return {
    documents: data?.documents ?? NO_ITEMS,
    lists: data?.lists ?? NO_ITEMS,
    history: data?.history,
    currentPhaseId: context.state?.data?.currentPhase?.id,
    initialSelection: dialogContext.state?.archiveConfiguration,
    isLoading: !data && !error,
    error,
    retry: () => setAttempt((count) => count + 1),
    onConfigurationChange: (archiveConfiguration: IArchiveConfiguration) =>
      dialogContext.dispatch(SET_ARCHIVE_CONFIGURATION({ archiveConfiguration }))
  }
}
