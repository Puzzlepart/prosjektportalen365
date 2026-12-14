import { UnknownAction } from '@reduxjs/toolkit'
import { IdeaConfigurationModel } from 'models'
import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { Dispatch, useEffect } from 'react'
import { getPickableProcesses, readLocation, resolveLocation } from './ideaLocation'
import { readChoices } from './ideaModuleStorage'
import { DATA_FETCH_FAILED, DATA_FETCHED } from './reducer'
import { IIdeaModuleProps, IIdeaProcessData } from './types'

/**
 * What the module shows of one process: a process on one list is read through the shared list
 * read, with what the user may do in it (add ideas; edit every idea, as a processor, D34); a pair
 * not moved yet only by the addresses of its old lists. A list that cannot be read is marked, so
 * the other processes still show. A permission check that fails leaves the user without the
 * registration and the queues.
 *
 * @param props The module's props, with the data adapter
 * @param process The process
 * @param trackError Counts a failed read for usage statistics, by its code
 */
async function readProcess(
  props: IIdeaModuleProps,
  process: IdeaConfigurationModel,
  trackError: (error: unknown) => void
): Promise<IIdeaProcessData> {
  try {
    if (!process.isMoved) {
      return { legacyLists: await props.dataAdapter.getLegacyIdeaLists(process) }
    }
    const [list, permissions] = await Promise.all([
      props.dataAdapter.getIdeaProcessData(process),
      props.dataAdapter.getIdeaPermissions(process).catch((error) => {
        trackError(error)
        return { canAdd: false, isProcessor: false }
      })
    ])
    return { list, permissions }
  } catch (error) {
    trackError(error)
    return { failed: true }
  }
}

/**
 * Read every idea process when the module mounts, and again when the settings ask (`reload`): the
 * rows of Idékonfigurasjon, then each process's list at the same time, and what to show first,
 * from the address and what the user chose on this device. When Idékonfigurasjon cannot be read
 * the module says so. A failed read is counted for usage statistics, once, by its error code.
 *
 * @param props The module's props, with the data adapter
 * @param dispatch The module reducer's dispatch
 * @param reload How many times the settings have asked for the processes again
 */
export function useIdeaModuleDataFetch(
  props: IIdeaModuleProps,
  dispatch: Dispatch<UnknownAction>,
  reload = 0
) {
  const telemetry = useTelemetry()
  useEffect(() => {
    let isMounted = true
    const fetchData = async () => {
      let processes: IdeaConfigurationModel[]
      try {
        processes = await props.dataAdapter.getIdeaProcesses(props.ideaConfigurationList)
      } catch (error) {
        telemetry.trackError(error)
        if (isMounted) {
          dispatch(
            DATA_FETCH_FAILED({
              title: strings.Idea.ConfigurationErrorTitle,
              message: format(strings.Idea.ListNotReadableText, props.ideaConfigurationList)
            })
          )
        }
        return
      }
      const entries = await Promise.all(
        processes.map(
          async (process) =>
            [process.id, await readProcess(props, process, telemetry.trackError)] as const
        )
      )
      if (!isMounted) return
      const processData = Object.fromEntries(entries)
      dispatch(
        DATA_FETCHED({
          processes,
          processData,
          location: resolveLocation(
            readLocation(),
            getPickableProcesses(processes, processData),
            readChoices(props.webAbsoluteUrl),
            true,
            processes
          )
        })
      )
    }
    void fetchData()
    return () => {
      isMounted = false
    }
  }, [reload])
}
