import { ProjectPhaseModel } from 'pp365-shared-library/lib/models'
import { IProjectPhasesProps } from './types'

/**
 * Whether the phase selector shows `phase` as a decision point: its term is marked as one, and
 * the web part is not set to draw decision points as phases. The shape, the name read to a screen
 * reader and the texts of the change all follow it.
 *
 * @param props The web part's properties
 * @param phase The step; none gives false
 */
export function isShownAsDecisionPoint(
  props: Pick<IProjectPhasesProps, 'showDecisionPoints'>,
  phase?: ProjectPhaseModel
): boolean {
  return !!props?.showDecisionPoints && !!phase?.isDecisionPoint
}
