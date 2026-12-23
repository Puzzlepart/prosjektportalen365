import { SPDataAdapter } from 'data'
import { IProjectDataProperties } from 'pp365-shared-library/lib/data'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { IProjectDataView } from './types'

/**
 * Reads the project's row in the hub's Prosjektdata for the «Prosjektdata» tab, once for the
 * dialog, so the tab shows it at once however often it is opened.
 *
 * @param id The row's id, as the setup found it; none when no project data was found
 */
export function useProjectDataView(id: number | undefined): IProjectDataView {
  const [data, setData] = useState<IProjectDataProperties>()
  const [loadFailed, setLoadFailed] = useState(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const reload = useCallback(async () => {
    if (!id) return
    try {
      const loaded = await SPDataAdapter.getProjectDataProperties(id)
      if (!mounted.current) return
      setData(loaded)
      setLoadFailed(false)
    } catch {
      if (mounted.current) setLoadFailed(true)
    }
  }, [id])

  useEffect(() => {
    void reload()
  }, [reload])

  return useMemo(() => ({ data, loadFailed, reload }), [data, loadFailed, reload])
}
