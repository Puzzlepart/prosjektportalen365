import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { useIdeaModuleContext } from '../../context'
import { canScoreIdea, getIdeaPhase, readScore, SCORING_CRITERIA } from '../../ideaFlow'
import { countScored } from '../../ideaScoring'
import { OPEN_SCORING } from '../../reducer'

/**
 * Component logic hook for `ScoreCell`: the score as SharePoint computed it, or how many of the
 * five criteria are set while some are not (D12), and nothing before any is. A processor opens the
 * scoring drawer from it once the idea is in processing, as on the idea page: «Vurder idé» while the
 * idea is not scored (R5).
 *
 * @param item The idea's row
 */
export function useScoreCell(item: Record<string, any>) {
  const { permissions, process, dispatch } = useIdeaModuleContext()
  const scored = countScored(item)
  const score = readScore(item.GtIdeaScore)
  let text = ''
  if (scored === SCORING_CRITERIA.length) text = score === undefined ? '' : String(score)
  else if (scored > 0) text = format(strings.Idea.ScoredCountText, scored, SCORING_CRITERIA.length)
  return {
    text,
    canScore: canScoreIdea(getIdeaPhase(item, process), permissions.isProcessor),
    // The button's name holds what it shows, and says what it does (WCAG 2.5.3).
    actionText: format(strings.Idea.ScoringPanelTitle, item.Title),
    openScoring: () => dispatch(OPEN_SCORING({ ideaId: item.Id }))
  } as const
}
