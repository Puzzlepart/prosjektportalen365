import { PositioningVirtualElement, TooltipProps, useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import resource from 'SharedResources'
import { useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../../context'
import { canScoreIdea, getIdeaPhase, readScore, SCORING_CRITERIA } from '../../ideaFlow'
import { countScored, IIdeaScoring, MAX_SCORE, readScoring } from '../../ideaScoring'
import { OPEN_SCORING } from '../../reducer'

/** How long the pointer rests on a score before its criteria show, as a status report's details. */
const SHOW_DELAY = 500

/**
 * What the tooltip shows, in a sentence for screen readers: «Strategisk verdi: 4, Risiko: Ikke
 * satt. 1 til 5, der 5 er best».
 *
 * @param scoring The idea's scoring
 */
function describeScoring({ criteria, adjustment }: IIdeaScoring): string {
  const values = criteria.map(({ title, level, number }) =>
    format(strings.NameValueLabel, title, number ?? level ?? strings.NotSet)
  )
  if (adjustment) values.push(format(strings.NameValueLabel, adjustment.label, adjustment.value))
  return `${values.join(', ')}. ${strings.Idea.ScoreScaleText}`
}

/**
 * Component logic hook for `ScoreCell`: the score as SharePoint computed it, or how many of the
 * five criteria are set while some are not (D12), and nothing before any is, with the length of the
 * bar beside a full score (D105) and what the score is made of (D112). A processor opens the scoring
 * drawer from it once the idea is in processing, as on the idea page: «Vurder idé» while the idea is
 * not scored (R5).
 *
 * @param item The idea's row
 */
export function useScoreCell(item: Record<string, any>) {
  const { permissions, process, list, dispatch } = useIdeaModuleContext()
  const descriptionId = useId('idea-score')
  const scored = countScored(item)
  const score = readScore(item.GtIdeaScore)
  const isScored = scored === SCORING_CRITERIA.length && score !== undefined
  let text = ''
  if (isScored) text = String(score)
  else if (scored > 0 && scored < SCORING_CRITERIA.length)
    text = format(strings.Idea.ScoredCountText, scored, SCORING_CRITERIA.length)
  const scoring = useMemo(
    () => (text ? readScoring(item, list?.fields) : undefined),
    [text, item, list]
  )

  // The tooltip is placed against a stand-in for the score with no clipping of its own: placed
  // against the score, Fluent hides it as escaped from the cell, which clips its content.
  const [scoreElement, setScoreElement] = useState<HTMLElement | null>(null)
  const target = useMemo<PositioningVirtualElement | undefined>(
    () =>
      scoreElement
        ? { getBoundingClientRect: () => scoreElement.getBoundingClientRect() }
        : undefined,
    [scoreElement]
  )
  // Beside the score, where it hides none of the scores above and below it.
  const tooltip: Pick<TooltipProps, 'relationship' | 'showDelay' | 'withArrow' | 'positioning'> = {
    relationship: 'inaccessible',
    showDelay: SHOW_DELAY,
    withArrow: true,
    positioning: { target, position: 'after', fallbackPositions: ['before', 'below', 'above'] }
  }

  return {
    text,
    // The bar's length, full at the most the criteria give: an adjustment can take the score past
    // either end. None while the idea is not fully scored.
    barValue: isScored ? Math.min(Math.max(score, 0), MAX_SCORE) : undefined,
    canScore: canScoreIdea(getIdeaPhase(item, process), permissions.isProcessor),
    // The button's name holds what it shows, and says what it does (WCAG 2.5.3).
    actionText: format(strings.Idea.ScoringPanelTitle, item.Title),
    openScoring: () => dispatch(OPEN_SCORING({ ideaId: item.Id })),
    scoring,
    name: format(strings.NameValueLabel, resource.SiteFields_GtIdeaScore_DisplayName, text),
    description: scoring && describeScoring(scoring),
    descriptionId: scoring && descriptionId,
    setScoreElement,
    tooltip
  } as const
}
