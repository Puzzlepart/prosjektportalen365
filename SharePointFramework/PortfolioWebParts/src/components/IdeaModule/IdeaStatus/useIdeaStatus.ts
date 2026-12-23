import * as strings from 'PortfolioWebPartsStrings'
import { FluentIconName, format } from 'pp365-shared-library'
import resource from 'SharedResources'
import { useIdeaModuleContext } from '../context'
import { DECISION_FIELDS, getStepChoices, isFullyScored, RECOMMENDATION_FIELDS } from '../ideaFlow'
import { IdeaPhase } from '../types'

/**
 * How a status looks: an approval, a consideration, a rejection, another choice, which a customer
 * has added to the process, or none yet: the idea waits for its next step.
 */
export type IdeaStatusKind = 'approve' | 'consideration' | 'reject' | 'other' | 'waiting'

/** Each kind's icon: a shape of its own, so the colour never tells it alone (WCAG 1.4.1). */
const KIND_ICONS: Record<IdeaStatusKind, FluentIconName> = {
  approve: 'CheckmarkCircle',
  consideration: 'PauseCircle',
  reject: 'DismissCircle',
  other: 'ClipboardTask',
  waiting: 'Clock'
}

/**
 * Component logic hook for `IdeaStatus` (D108): the recommendation while the idea is registered and
 * the decision after, with its comment; and before there is one, the step the idea waits for, as
 * its queue on the start page has it.
 */
export function useIdeaStatus() {
  const { idea, process, list } = useIdeaModuleContext()
  const isRegistered = idea.phase === IdeaPhase.Registration
  const [fieldName, commentFieldName] = isRegistered ? RECOMMENDATION_FIELDS : DECISION_FIELDS
  const value: string | undefined = idea.item[fieldName]

  if (!value) {
    const waitingFor = isFullyScored(idea.item)
      ? strings.Idea.WaitingForDecisionText
      : strings.Idea.WaitingForScoringText
    return {
      kind: 'waiting' as IdeaStatusKind,
      iconName: KIND_ICONS.waiting,
      title: isRegistered ? strings.Idea.WaitingForRecommendationText : waitingFor
    }
  }

  const key = getStepChoices(process, isRegistered ? 'recommendation' : 'decision').find(
    (choice) => choice.recommendation === value
  )?.key
  // A decision «Godkjent og synkronisert» is no choice of the process, but approves (D36).
  const status = idea.phase === IdeaPhase.Provisioned ? 'approve' : key
  const kind = (status in KIND_ICONS ? status : 'other') as IdeaStatusKind
  const name =
    list?.listColumns.find((column) => column.fieldName === fieldName)?.name ??
    (isRegistered
      ? resource.SiteFields_GtIdeaRecommendation_DisplayName
      : resource.SiteFields_GtIdeaDecision_DisplayName)
  return {
    kind,
    iconName: KIND_ICONS[kind],
    title: format(strings.NameValueLabel, name, value),
    comment: (idea.item[commentFieldName] as string | undefined) || undefined
  }
}
