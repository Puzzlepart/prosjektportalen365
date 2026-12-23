import { useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import resource from 'SharedResources'
import { useMemo } from 'react'
import { useIdeaModuleContext } from '../context'
import { readScore, SCORING_CRITERIA } from '../ideaFlow'
import { countScored, readScoring } from '../ideaScoring'

/**
 * Component logic hook for `IdeaScoringSection`: the open idea's scoring as SharePoint computed
 * it (D10): the score, or how many of the five criteria are set while some are not (D12); the
 * priority; each criterion with its number and its level's text; and the adjustment with its
 * comment. An idea with neither a criterion nor an adjustment is not scored yet.
 */
export function useIdeaScoringSection() {
  const { idea, list } = useIdeaModuleContext()
  const headingId = useId('idea-scoring')
  const item = idea?.item ?? {}
  const { criteria, adjustment } = useMemo(
    () => readScoring(idea?.item ?? {}, list?.fields),
    [idea?.item, list]
  )
  const scored = countScored(item)
  const score = readScore(item.GtIdeaScore)
  return {
    headingId,
    isScored: scored > 0 || !!adjustment,
    scoreLabel: resource.SiteFields_GtIdeaScore_DisplayName,
    scoreText:
      scored === SCORING_CRITERIA.length
        ? String(score ?? '')
        : format(strings.Idea.ScoredCountText, scored, SCORING_CRITERIA.length),
    priorityLabel: resource.SiteFields_GtIdeaPriority_DisplayName,
    priority: item.GtIdeaPriority as string | undefined,
    criteria,
    adjustment
  } as const
}
