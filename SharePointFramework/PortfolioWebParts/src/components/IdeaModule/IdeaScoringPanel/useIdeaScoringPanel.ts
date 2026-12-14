import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import resource from 'SharedResources'
import { useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import { focusMarked, SCORE_FOCUS_TARGET } from '../focusTargets'
import { readScore, SCORING_CRITERIA } from '../ideaFlow'
import {
  computePriority,
  computeScore,
  countScored,
  getScoringCriteria,
  readPriorityRule
} from '../ideaScoring'
import { CLOSE_SCORING, IDEA_SAVED } from '../reducer'
import { useIdeaReadBack } from '../useIdeaReadBack'

/**
 * The idea whose scoring drawer is open, if any.
 */
export function useScoringTarget(): Record<string, any> | undefined {
  const { state, list } = useIdeaModuleContext()
  const ideaId = state.scoring?.ideaId
  return ideaId ? list?.listItems.find((item) => item.Id === ideaId) : undefined
}

/**
 * Component logic hook for `IdeaScoringPanel` (R5, D41): the five criteria with the levels the
 * list's fields word, the adjustment, and its comment, required when the adjustment is not 0. The
 * score and the priority follow the choices, the priority by the limits read from the list's
 * formula (D11) and «Ikke satt» while a criterion is not set (D12); with a formula of another shape
 * the priority is left to the list. A scoring may be saved unfinished. The save is counted for
 * usage statistics, the idea read again, so the page shows what SharePoint computed, and the save
 * told in a toast; a save that fails is told in the drawer, which keeps what was chosen.
 *
 * @param idea The idea's row, as the drawer opened on it
 */
export function useIdeaScoringPanel(idea: Record<string, any>) {
  const { dispatch, process, list, itemActions, notify } = useIdeaModuleContext()
  const telemetry = useTelemetry()
  const readBack = useIdeaReadBack()
  const criteria = useMemo(
    () => getScoringCriteria(list?.fields).filter(({ levels }) => levels.length > 0),
    [list]
  )
  const rule = useMemo(() => readPriorityRule(list?.fields), [list])
  const [values, setValues] = useState<Record<string, string | undefined>>(() =>
    Object.fromEntries(
      SCORING_CRITERIA.map((fieldName) => [fieldName, idea[fieldName] || undefined])
    )
  )
  const [adjustment, setAdjustment] = useState(() => String(readScore(idea.GtIdeaManualScore) ?? 0))
  const [comment, setComment] = useState<string>(() => idea.GtIdeaManualComment ?? '')
  const [isSaving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  const adjustmentNumber = adjustment.trim() ? Number(adjustment.replace(',', '.')) : 0
  const isAdjustmentValid = isFinite(adjustmentNumber)
  const isCommentRequired = isAdjustmentValid && adjustmentNumber !== 0
  const isCommentMissing = isCommentRequired && !comment.trim()
  const score = computeScore(values, isAdjustmentValid ? adjustmentNumber : 0)
  const scored = countScored(values)

  /**
   * Saves the criteria chosen, the adjustment and its comment, and closes the drawer.
   */
  const saveScoring = async () => {
    setSaving(true)
    setError(undefined)
    const properties = {
      ...Object.fromEntries(
        SCORING_CRITERIA.filter((fieldName) => values[fieldName]).map((fieldName) => [
          fieldName,
          values[fieldName]
        ])
      ),
      GtIdeaManualScore: adjustmentNumber,
      GtIdeaManualComment: comment.trim()
    }
    try {
      await itemActions.updateItem(idea.Id, properties)
    } catch {
      // The shared item hook counted the failure once, by its code.
      setError(strings.Idea.ScoringFailedText)
      setSaving(false)
      return
    }
    telemetry.track('idea.scored')
    const item = await readBack(idea.Id, { ...idea, ...properties })
    dispatch(IDEA_SAVED({ processId: process.id, item }))
    dispatch(CLOSE_SCORING())
    notify('success', strings.Idea.ScoringSavedTitle)
    focusMarked(SCORE_FOCUS_TARGET, idea.Id)
  }

  /**
   * Closes the drawer without saving, and gives the focus back to where it was opened.
   */
  const cancel = () => {
    if (isSaving) return
    dispatch(CLOSE_SCORING())
    focusMarked(SCORE_FOCUS_TARGET, idea.Id)
  }

  return {
    title: format(strings.Idea.ScoringPanelTitle, idea.Title),
    criteria,
    values,
    setLevel: (fieldName: string, level: string) =>
      setValues((previous) => ({ ...previous, [fieldName]: level })),
    scoreLabel: resource.SiteFields_GtIdeaScore_DisplayName,
    scoreText:
      scored === SCORING_CRITERIA.length
        ? String(score)
        : format(strings.Idea.ScoredCountText, scored, SCORING_CRITERIA.length),
    priorityLabel: resource.SiteFields_GtIdeaPriority_DisplayName,
    priority: rule ? computePriority(rule, values, score) : undefined,
    adjustment,
    setAdjustment,
    adjustmentLabel: resource.SiteFields_GtIdeaManualScore_DisplayName,
    adjustmentError: isAdjustmentValid ? undefined : strings.Idea.AdjustmentInvalidText,
    comment,
    setComment,
    commentLabel: resource.SiteFields_GtIdeaManualComment_DisplayName,
    isCommentRequired,
    commentError: isCommentMissing ? strings.Idea.AdjustmentCommentRequiredText : undefined,
    error,
    isSaving,
    canSave: !isSaving && isAdjustmentValid && !isCommentMissing,
    save: () => {
      void saveScoring()
    },
    cancel
  } as const
}
