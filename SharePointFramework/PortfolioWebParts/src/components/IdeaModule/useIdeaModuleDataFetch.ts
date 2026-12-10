import { UnknownAction } from '@reduxjs/toolkit'
import { IdeaConfigurationModel } from 'models'
import * as strings from 'PortfolioWebPartsStrings'
import { format, parseUrlHash } from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { Dispatch, useEffect } from 'react'
import { DATA_FETCH_FAILED, DATA_FETCHED } from './reducer'
import { IIdeaModuleProps, IIdeaProcessData } from './types'

/**
 * The process the address names by its id, or the first.
 *
 * @param processes The processes
 */
export function resolveSelectedProcess(
  processes: IdeaConfigurationModel[]
): IdeaConfigurationModel {
  const id = parseUrlHash().get('process')
  return processes.find((process) => process.id === id) ?? processes[0]
}

/**
 * What the module shows of one process: a process on one list is read through the shared list
 * read, a pair not moved yet only by the addresses of its old lists. A list that cannot be read
 * is marked, so the other processes still show.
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
    return { list: await props.dataAdapter.getIdeaProcessData(process) }
  } catch (error) {
    trackError(error)
    return { failed: true }
  }
}

/**
 * Read every idea process once, when the module mounts: the rows of Idékonfigurasjon, then each
 * process's list at the same time. When Idékonfigurasjon cannot be read the module says so. A
 * failed read is counted for usage statistics, once, by its error code.
 *
 * @param props The module's props, with the data adapter
 * @param dispatch The module reducer's dispatch
 */
export function useIdeaModuleDataFetch(props: IIdeaModuleProps, dispatch: Dispatch<UnknownAction>) {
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
      dispatch(
        DATA_FETCHED({
          processes,
          processData: Object.fromEntries(entries),
          selectedProcessId: resolveSelectedProcess(processes)?.id
        })
      )
    }
    void fetchData()
    return () => {
      isMounted = false
    }
  }, [])
}
