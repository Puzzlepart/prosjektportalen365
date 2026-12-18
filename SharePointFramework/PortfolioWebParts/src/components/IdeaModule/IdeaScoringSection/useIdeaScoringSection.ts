import { useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import resource from 'SharedResources'
import { useMemo } from 'react'
import { useIdeaModuleContext } from '../context'
import { readScore, SCORING_CRITERIA } from '../ideaFlow'
import { countScored, getScoringCriteria, levelNumber } from '../ideaScoring'

/**
 * Component logic hook for `IdeaScoringSection`: the open idea's scoring as SharePoint computed
 * it (D10): the score, or how many of the five criteria are set while some are not (D12); the
 * priority; each criterion with its number and its level's text; and the adjustment with its
 * comment. An idea with neither a criterion nor an adjustment is not scored yet.
 */
export function useIdeaScoringSection() {
  const { idea, list } = useIdeaModuleContext()
  const headingId = useId('idea-scoring')
  const criteria = useMemo(() => getScoringCriteria(list?.fields), [list])
  const item = idea?.item ?? {}
  const scored = countScored(item)
  const adjustment = readScore(item.GtIdeaManualScore) ?? 0
  const score = readScore(item.GtIdeaScore)
  return {
    headingId,
    isScored: scored > 0 || adjustment !== 0,
    scoreLabel: resource.SiteFields_GtIdeaScore_DisplayName,
    scoreText:
      scored === SCORING_CRITERIA.length
        ? String(score ?? '')
        : format(strings.Idea.ScoredCountText, scored, SCORING_CRITERIA.length),
    priorityLabel: resource.SiteFields_GtIdeaPriority_DisplayName,
    priority: item.GtIdeaPriority as string | undefined,
    criteria: criteria.map((criterion) => ({
      ...criterion,
      level: item[criterion.fieldName] as string | undefined,
      number: levelNumber(item[criterion.fieldName])
    })),
    adjustment:
      adjustment !== 0
        ? {
            label: resource.SiteFields_GtIdeaManualScore_DisplayName,
            value: adjustment > 0 ? `+${adjustment}` : String(adjustment),
            comment: item.GtIdeaManualComment as string | undefined
          }
        : undefined
  } as const
}
