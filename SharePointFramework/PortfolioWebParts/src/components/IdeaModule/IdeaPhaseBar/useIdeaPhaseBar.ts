import { FluentIconName } from 'pp365-shared-library'
import { useIdeaModuleContext } from '../context'
import { getPhaseName, IDEA_PHASES } from '../ideaFlow'
import { IdeaPhase } from '../types'
import { IIdeaPhaseStep } from './types'

/** Each phase's icon in the bar. */
const PHASE_ICONS: Record<IdeaPhase, FluentIconName> = {
  [IdeaPhase.Registration]: 'Lightbulb',
  [IdeaPhase.Processing]: 'Edit',
  [IdeaPhase.ApprovedForConcept]: 'CheckmarkCircle',
  [IdeaPhase.Provisioned]: 'BoxToolbox'
}

/**
 * Component logic hook for `IdeaPhaseBar`: the phases an idea goes through, by the names the menu
 * and the overview use, the one the open idea is in marked as current (D36).
 */
export function useIdeaPhaseBar(): IIdeaPhaseStep[] {
  const context = useIdeaModuleContext()
  return IDEA_PHASES.map((phase) => ({
    phase,
    name: getPhaseName(phase),
    iconName: PHASE_ICONS[phase],
    isCurrent: context.idea?.phase === phase
  }))
}
