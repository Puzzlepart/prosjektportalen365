import { IdeaConfigurationModel } from 'models'
import * as strings from 'PortfolioWebPartsStrings'
import { IListColumn } from 'pp365-shared-library'
import { getIdeaStage, getPhaseName, IDEA_STAGES } from './ideaFlow'
import { IdeaStage } from './types'

/** The phase's column, which is no field of the list: the recommendation and the decision say it. */
export const PHASE_COLUMN_KEY = 'phase'

/**
 * The column «Fase» of a list of ideas (D99), for rows from `withPhase`. It can be grouped by.
 */
export function getPhaseColumn(): IListColumn {
  return {
    key: PHASE_COLUMN_KEY,
    fieldName: PHASE_COLUMN_KEY,
    name: strings.Idea.GroupByPhase,
    minWidth: 130,
    maxWidth: 180,
    data: { isGroupable: true }
  }
}

/**
 * The ideas' rows with the phase's name, or «Avvist», as the value of the column «Fase», so the
 * search, the filters and the Excel export read it as they read a field.
 *
 * @param items The ideas' rows
 * @param process The ideas' process, whose choices say the phase
 */
export function withPhase(
  items: Record<string, any>[],
  process: Pick<IdeaConfigurationModel, 'registration' | 'processing'>
): Record<string, any>[] {
  return items.map((item) => ({
    ...item,
    [PHASE_COLUMN_KEY]: getPhaseName(getIdeaStage(item, process))
  }))
}

/**
 * The phase, or the rejected, that a row's value in the column «Fase» names.
 *
 * @param name A phase's name, as `withPhase` puts it on the row
 */
export function getStageByName(name: string): IdeaStage | undefined {
  return IDEA_STAGES.find((stage) => getPhaseName(stage) === name)
}

/**
 * Compares two phases by name in the flow's order, the rejected last (D98), not by the alphabet.
 *
 * @param a A phase's name
 * @param b Another's
 */
export function comparePhaseNames(a: string, b: string): number {
  const order = IDEA_STAGES.map(getPhaseName)
  return order.indexOf(a) - order.indexOf(b)
}
