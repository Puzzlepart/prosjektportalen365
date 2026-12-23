import * as strings from 'PortfolioWebPartsStrings'
import { FluentIconName } from 'pp365-shared-library'
import { useIdeaModuleContext } from '../context'
import { getPhaseName, IDEA_PHASES } from '../ideaFlow'
import { IdeaPhase, IdeaStage } from '../types'
import { IIdeaPhaseStep } from './types'

/** The icon of a phase the idea has been through, whichever it is. */
const DONE_ICON: FluentIconName = 'CheckmarkCircle'

/** Each phase's icon in the bar, for the phase the idea is in and those ahead. */
const PHASE_ICONS: Record<IdeaStage, FluentIconName> = {
  [IdeaPhase.Registration]: 'Lightbulb',
  [IdeaPhase.Processing]: 'Edit',
  [IdeaPhase.ApprovedForConcept]: 'ApprovalsApp',
  [IdeaPhase.Provisioned]: 'BoxToolbox',
  rejected: 'DismissCircle'
}

/**
 * Component logic hook for `IdeaPhaseBar`: the phases an idea goes through, by the names the menu
 * and the overview use, the one the open idea is in marked as current (D36), those before it as done
 * and those after as remaining (D111). A rejected idea has the phases it reached and then «Avvist»,
 * since the rest are not ahead of it (D98).
 */
export function useIdeaPhaseBar(): IIdeaPhaseStep[] {
  const { idea } = useIdeaModuleContext()
  const stages: IdeaStage[] =
    idea?.stage === 'rejected'
      ? [...IDEA_PHASES.slice(0, IDEA_PHASES.indexOf(idea.phase) + 1), 'rejected']
      : IDEA_PHASES
  const current = stages.indexOf(idea?.stage)
  return stages.map((stage, index) => {
    const isDone = index < current
    const isRemaining = index > current
    return {
      stage,
      name: getPhaseName(stage),
      iconName: isDone ? DONE_ICON : PHASE_ICONS[stage],
      state: isDone ? 'done' : isRemaining ? 'remaining' : 'current',
      stateText: isDone
        ? strings.Idea.PhaseDoneText
        : isRemaining
          ? strings.Idea.PhaseRemainingText
          : undefined
    }
  })
}
