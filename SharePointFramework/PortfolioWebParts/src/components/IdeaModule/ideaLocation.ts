import { IdeaConfigurationModel } from 'models'
import { MouseEvent } from 'react'
import { parseUrlHash } from 'pp365-shared-library'
import { isIdeaViewKey } from './ideaViews'
import { IIdeaModuleChoices } from './ideaModuleStorage'
import { IIdeaModuleLocation, IIdeaProcessData } from './types'

/**
 * The processes the user can pick: those whose list could be read, and the pairs not moved yet,
 * whose old lists the module links to. A process whose list the user cannot read is left out, so
 * a user with access to one process gets no picker.
 *
 * @param processes Every process
 * @param processData What was read of each
 */
export function getPickableProcesses(
  processes: IdeaConfigurationModel[],
  processData: Record<number, IIdeaProcessData>
): IdeaConfigurationModel[] {
  return processes.filter((process) => !processData[process.id]?.failed)
}

/**
 * What the address asks the module to show: `#process=2&view=recommend&ideaId=5`. An idea named
 * as `?ideaId=5`, as older links do, counts too.
 */
export function readLocation(): IIdeaModuleLocation {
  const hash = parseUrlHash()
  const processId = hash.get('process')
  const view = hash.get('view')
  const ideaId =
    hash.get('ideaId') ?? Number(new URLSearchParams(window.location.search).get('ideaId'))
  return {
    processId: typeof processId === 'number' ? processId : undefined,
    view: isIdeaViewKey(view) || view === 'settings' ? view : undefined,
    ideaId: typeof ideaId === 'number' && ideaId > 0 ? ideaId : undefined
  }
}

/**
 * The fragment of an address that shows a location: `#process=2&view=recommend&ideaId=5`. The
 * process is named only on a hub with several, so a hub with one keeps the addresses it had.
 *
 * @param target What to show
 * @param namesProcess Whether the hub has several processes
 */
export function getLocationHash(target: IIdeaModuleLocation, namesProcess: boolean): string {
  const entries: string[] = []
  if (namesProcess && target.processId) entries.push(`process=${target.processId}`)
  if (target.view) entries.push(`view=${target.view}`)
  if (target.ideaId) entries.push(`ideaId=${target.ideaId}`)
  return `#${entries.join('&')}`
}

/**
 * What the module shows for an address. A process the address names comes first. An address
 * with a view or an idea but no process is from a hub with one process, so it is the first. A
 * bare address opens the process the user chose before (D7), or the only one the user can pick;
 * with several and none chosen, the picker shows. At the start (`isStart`), a bare address opens
 * «Alle ideer» for a user who chose to open in the overview (D15).
 *
 * @param target What the address asks for
 * @param processes The processes the user can pick: those whose list could be read, and the pairs
 *  not moved yet
 * @param choices What the user chose on this device
 * @param isStart Whether the module is just opened
 * @param allProcesses Every process, of which the settings may name one whose list cannot be read
 */
export function resolveLocation(
  target: IIdeaModuleLocation,
  processes: IdeaConfigurationModel[],
  choices: IIdeaModuleChoices,
  isStart: boolean,
  allProcesses: IdeaConfigurationModel[] = processes
): IIdeaModuleLocation {
  const isBare = !target.view && !target.ideaId
  // The settings may show a process whose list cannot be read, to correct it (D43): the one the
  // address names, or else the first, as on a hub with one process.
  const settingsProcess =
    target.view === 'settings'
      ? allProcesses.find((p) => p.id === (target.processId ?? allProcesses[0]?.id) && p.isMoved)
      : undefined
  const process =
    processes.find((p) => p.id === target.processId) ??
    settingsProcess ??
    (!isBare && !target.processId ? processes[0] : undefined) ??
    processes.find((p) => p.id === choices.processId) ??
    (processes.length === 1 ? processes[0] : undefined)
  if (!process) return {}
  if (isBare && isStart && choices.openInOverview) {
    return { processId: process.id, view: 'all' }
  }
  return { processId: process.id, view: target.view, ideaId: target.ideaId }
}

/**
 * Whether a click on a link is a plain one, which the module handles itself: a click with a
 * modifier key opens the link as the browser does.
 *
 * @param event The click
 */
export function isPlainClick(event: MouseEvent<HTMLElement>): boolean {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey
}
